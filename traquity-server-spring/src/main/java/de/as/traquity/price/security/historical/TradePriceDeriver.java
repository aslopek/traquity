package de.as.traquity.price.security.historical;

import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.BUY;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.SELL;
import static org.springframework.transaction.TransactionDefinition.PROPAGATION_REQUIRES_NEW;
import static org.springframework.transaction.annotation.Propagation.REQUIRES_NEW;

import de.as.traquity.portfolio.PortfolioService;
import de.as.traquity.portfolio.transaction.Trade;
import de.as.traquity.portfolio.transaction.TransactionChangedEvent;
import de.as.traquity.portfolio.transaction.TransactionService;
import de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto;
import de.as.traquity.security.stocksplit.StockSplitService;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

@Slf4j
@Component
@RequiredArgsConstructor
class TradePriceDeriver {

  private static final Set<TransactionTypeDto> TRADE_TYPES = Set.of(BUY, SELL);

  private final TransactionService transactionService;
  private final StockSplitService stockSplitService;
  private final PortfolioService portfolioService;
  private final HistoricalSecurityPriceServiceImpl priceService;
  private final MathContext mathContext;
  private final PlatformTransactionManager transactionManager;

  @TransactionalEventListener
  @Transactional(propagation = REQUIRES_NEW)
  public void deriveTradePrices(TransactionChangedEvent event) {
    Stream.of(event.previous(), event.current())
        .filter(transaction -> transaction != null && TRADE_TYPES.contains(transaction.getTransactionType()))
        .forEach(trade -> deriveTradePrice(trade.getSecurityId(), trade.getDate()));
  }

  /**
   * Derives the price of each date that has a trade but no stored price from the last trade of that date, free buys left out. A date with
   * a stored price keeps it. Each security's prices are stored in a transaction of their own, all or none. Failing to derive the prices of
   * one security does not stop the other securities from being priced.
   */
  public void deriveMissingTradePrices() {
    Map<Long, Map<LocalDate, Trade>> lastTradesBySecurityId = new HashMap<>();
    // the trades come oldest first, so the last trade of a date replaces the ones before it
    transactionService.forEachTradeExceptFreeBuys(trade -> lastTradesBySecurityId
        .computeIfAbsent(trade.securityId(), securityId -> new HashMap<>())
        .put(trade.date(), trade));

    TransactionTemplate perSecurityTransaction = new TransactionTemplate(transactionManager);
    perSecurityTransaction.setPropagationBehavior(PROPAGATION_REQUIRES_NEW);
    lastTradesBySecurityId.forEach((securityId, lastTradeByDate) ->
        tryDeriveMissingTradePrices(perSecurityTransaction, securityId, lastTradeByDate));
  }

  private void tryDeriveMissingTradePrices(TransactionTemplate transaction, long securityId, Map<LocalDate, Trade> lastTradeByDate) {
    try {
      transaction.executeWithoutResult(status -> {
        for (LocalDate date : priceService.getDatesWithoutPrice(securityId, lastTradeByDate.keySet())) {
          storePriceOf(lastTradeByDate.get(date));
        }
      });
    } catch (RuntimeException e) {
      log.warn("Failed to derive prices from the trades of security {}", securityId, e);
    }
  }

  private void deriveTradePrice(long securityId, LocalDate date) {
    List<Trade> trades = transactionService.getTradesExceptFreeBuys(securityId, date);
    if (trades.isEmpty()) {
      priceService.removeTradePrice(securityId, date);
      return;
    }

    storePriceOf(trades.getLast());
  }

  private void storePriceOf(Trade trade) {
    BigDecimal multiplier = stockSplitService.getSplitMultiplierAfter(trade.securityId(), trade.date());
    // split-adjusted from the original quantity, which works for trades entered after the stock split, too
    BigDecimal splitAdjustedQuantity = trade.quantityOriginal().multiply(multiplier, mathContext);

    HistoricalSecurityPrice price = new HistoricalSecurityPrice();
    price.setSecurityId(trade.securityId());
    price.setDate(trade.date());
    price.setPrice(trade.grossValue().divide(splitAdjustedQuantity, mathContext));
    price.setCurrency(portfolioService.getPortfolio(trade.portfolioId()).getCurrency());
    priceService.storeTradePrice(price);
  }
}
