package de.as.traquity.portfolio.holding;

import static de.as.traquity.common.arithmetic.MathFunctions.ratioOf;
import static de.as.traquity.common.arithmetic.MathFunctions.shareOf;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.BUY;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.SELL;
import static java.math.BigDecimal.ZERO;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.configuration.securitygroup.SecurityGroup;
import de.as.traquity.configuration.securitygroup.SecurityGroupService;
import de.as.traquity.exchangerates.OutdatedExchangeRateException;
import de.as.traquity.portfolio.Portfolio;
import de.as.traquity.portfolio.PortfolioService;
import de.as.traquity.portfolio.transaction.Transaction;
import de.as.traquity.portfolio.transaction.TransactionService;
import de.as.traquity.price.security.historical.HistoricalSecurityPriceService;
import de.as.traquity.security.SecurityService;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.BiFunction;
import java.util.stream.Collectors;
import lombok.AllArgsConstructor;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class PortfolioHoldingServiceImpl implements PortfolioHoldingService {

  private final PortfolioService portfolioService;
  private final TransactionService transactionService;
  private final HistoricalSecurityPriceService historicalSecurityPriceService;
  private final SecurityService securityService;
  private final SecurityGroupService securityGroupService;
  private final Clock clock;
  private final MathContext mathContext;

  @Override
  public PortfolioComposition getPortfolioHoldings(Set<Long> portfolioIds, boolean consolidateSecurityGroups)
      throws BadRequestException {
    List<Portfolio> portfolios = new ArrayList<>(portfolioIds.size());
    for (Long id : portfolioIds) {
      try {
        portfolios.add(portfolioService.getPortfolio(id));
      } catch (NotFoundException e) {
        throw new BadRequestException();
      }
    }

    Set<String> currencies = portfolios.stream().map(Portfolio::getCurrency).collect(Collectors.toSet());
    if (currencies.size() != 1) {
      throw new BadRequestException();
    }

    Map<HoldingKey, PortfolioHolding> holdingsById = new HashMap<>();
    List<PortfolioHolding> portfolioHoldings;
    PortfolioHolding existing;
    for (long id : portfolioIds) {
      portfolioHoldings = getPortfolioHoldings(id, false).getHoldings();
      for (PortfolioHolding holding : portfolioHoldings) {
        if (holdingsById.containsKey(holding.getHoldingKey())) {
          existing = holdingsById.get(holding.getHoldingKey());
          existing.setQuantity(existing.getQuantity().add(holding.getQuantity(), mathContext));
          existing.setPurchaseValueAbsolute(existing.getPurchaseValueAbsolute().add(holding.getPurchaseValueAbsolute(), mathContext));
          existing.setMarketValueAbsolute(existing.getMarketValueAbsolute().add(holding.getMarketValueAbsolute(),
              mathContext));
          existing.setReturnAbsolute(existing.getMarketValueAbsolute().subtract(existing.getPurchaseValueAbsolute(),
              mathContext));
          setReturnRelative(existing);
        } else {
          holdingsById.put(holding.getHoldingKey(), holding);
        }
      }
    }

    List<PortfolioHolding> consolidatedPortfolioHoldings = new ArrayList<>(holdingsById.size());
    BigDecimal sumPurchaseValue = ZERO;
    BigDecimal sumMarketValue = ZERO;
    for (PortfolioHolding holding : holdingsById.values()) {
      consolidatedPortfolioHoldings.add(holding);
      sumPurchaseValue = sumPurchaseValue.add(holding.getPurchaseValueAbsolute(), mathContext);
      sumMarketValue = sumMarketValue.add(holding.getMarketValueAbsolute(), mathContext);
    }
    for (PortfolioHolding holding : consolidatedPortfolioHoldings) {
      holding.setMarketValueRelative(shareOf(holding.getMarketValueAbsolute(), sumMarketValue, mathContext));
      holding.setPurchaseValueRelative(shareOf(holding.getPurchaseValueAbsolute(), sumPurchaseValue, mathContext));
    }

    if (consolidateSecurityGroups) {
      consolidatedPortfolioHoldings = consolidatePortfolioHoldings(consolidatedPortfolioHoldings);
    } else {
      setDisplayNames(consolidatedPortfolioHoldings);
    }

    consolidatedPortfolioHoldings.sort(Collections.reverseOrder());
    PortfolioComposition portfolioComposition = toPortfolioComposition(consolidatedPortfolioHoldings);
    portfolioComposition.setCurrency(portfolios.getFirst().getCurrency());
    return portfolioComposition;
  }

  @Override
  public PortfolioComposition getPortfolioHoldings(Long portfolioId, boolean consolidateSecurityGroups) throws BadRequestException {
    Portfolio portfolio;

    try {
      portfolio = portfolioService.getPortfolio(portfolioId);
    } catch (NotFoundException e) {
      throw new BadRequestException();
    }

    /*
     * size of the queue is the number of fractional shares measured in thousandths
     * e.g. 1.5 shares are represented as 1500 entries
     * each entry represents the price at which the share was bought
     *
     */
    Map<Long, Deque<ShareBatch>> fractionalSharesBySecurityId = new HashMap<>();
    List<Transaction> transactions = transactionService.getTransactions(Set.of(portfolioId), Set.of(BUY, SELL));
    Deque<ShareBatch> shareBatches;
    BigDecimal shares;
    BigDecimal pricePerShare;
    ShareBatch shareBatch;

    for (Transaction transaction : transactions) {
      if (!fractionalSharesBySecurityId.containsKey(transaction.getSecurityId())) {
        fractionalSharesBySecurityId.put(transaction.getSecurityId(), new LinkedList<>());
      }

      shareBatches = fractionalSharesBySecurityId.get(transaction.getSecurityId());
      shares = transaction.getQuantityForArithmeticOperations();
      pricePerShare = transaction.getGrossValue().divide(shares, mathContext);

      if (transaction.getTransactionType() == BUY) {
        shareBatches.addLast(new ShareBatch(shares, pricePerShare));
      } else if (transaction.getTransactionType() == SELL) {
        while (shares.compareTo(ZERO) > 0 && !shareBatches.isEmpty()) {
          shareBatch = shareBatches.peekFirst();

          if (shareBatch.remainingShares.compareTo(shares) <= 0) {
            shares = shares.subtract(shareBatch.remainingShares, mathContext);
            shareBatches.removeFirst();
          } else {
            shareBatch.remainingShares = shareBatch.remainingShares.subtract(shares, mathContext);
            shares = ZERO;
          }
        }
      }
    }

    List<PortfolioHolding> portfolioHoldings = new LinkedList<>();
    PortfolioHolding portfolioHolding;
    BigDecimal latestPrice;
    BigDecimal sumPurchaseValue = ZERO;
    BigDecimal sumMarketValue = ZERO;

    for (Map.Entry<Long, Deque<ShareBatch>> entry : fractionalSharesBySecurityId.entrySet()) {
      if (entry.getValue().isEmpty()) {
        continue;
      }
      try {
        latestPrice = historicalSecurityPriceService.getLatestPrice(entry.getKey(), portfolio.getCurrency()).getPrice();
      } catch (NotFoundException e) {
        latestPrice = null;
      } catch (OutdatedExchangeRateException e) {
        latestPrice = e.getConversionResult();
      }
      portfolioHolding = getHolding(entry.getValue(), portfolioId, entry.getKey(), latestPrice);
      portfolioHoldings.add(portfolioHolding);
      sumPurchaseValue = sumPurchaseValue.add(portfolioHolding.getPurchaseValueAbsolute(), mathContext);
      sumMarketValue = sumMarketValue.add(portfolioHolding.getMarketValueAbsolute(), mathContext);
    }

    for (PortfolioHolding holding : portfolioHoldings) {
      holding.setMarketValueRelative(shareOf(holding.getMarketValueAbsolute(), sumMarketValue, mathContext));
      holding.setPurchaseValueRelative(shareOf(holding.getPurchaseValueAbsolute(), sumPurchaseValue, mathContext));
    }

    if (consolidateSecurityGroups) {
      portfolioHoldings = consolidatePortfolioHoldings(portfolioHoldings);
    } else {
      setDisplayNames(portfolioHoldings);
    }
    portfolioHoldings.sort(Collections.reverseOrder());
    PortfolioComposition portfolioComposition = toPortfolioComposition(portfolioHoldings);
    portfolioComposition.setCurrency(portfolio.getCurrency());
    return portfolioComposition;
  }

  @Override
  public List<Lot> getLots(long portfolioId, long securityId) throws NotFoundException {
    List<Transaction> transactions = transactionService.getTransactions(Set.of(portfolioId),
        Set.of(securityId),
        Set.of(BUY, SELL));
    if (transactions.isEmpty()) {
      return new LinkedList<>();
    }

    List<Lot> lots = new ArrayList<>(transactions.size());

    for (Transaction transaction : transactions) {
      if (transaction.getTransactionType() == BUY) {
        Lot.add(lots, transaction, clock);
      } else {
        Lot.subtract(lots, transaction, mathContext);
      }
    }

    String currency = portfolioService.getPortfolio(portfolioId).getCurrency();
    for (Lot lot : lots) {
      lot.setCurrency(currency);
    }
    BigDecimal latestPrice;
    try {
      latestPrice = historicalSecurityPriceService.getLatestPrice(securityId, currency).getPrice();
    } catch (NotFoundException e) {
      latestPrice = null;
    } catch (OutdatedExchangeRateException e) {
      latestPrice = e.getConversionResult();
    }

    Lot.calculateReturns(lots, latestPrice, mathContext, clock);
    return lots;
  }

  private PortfolioHolding getHolding(Deque<ShareBatch> fractionalShares, long portfolioId, long securityId,
                                    BigDecimal currentPrice) {
    BigDecimal quantity = ZERO;
    BigDecimal purchaseValue = ZERO;
    ShareBatch shareBatch;
    BigDecimal partialSum;

    while (!fractionalShares.isEmpty()) {
      shareBatch = fractionalShares.pollFirst();

      partialSum = shareBatch.remainingShares.multiply(shareBatch.pricePerShare, mathContext);
      purchaseValue = purchaseValue.add(partialSum, mathContext);
      quantity = quantity.add(shareBatch.remainingShares, mathContext);
    }

    BigDecimal marketValue;

    if (currentPrice != null) {
      marketValue = quantity.multiply(currentPrice, mathContext);
    } else {
      marketValue = purchaseValue;
    }

    BigDecimal returnAbsolute = marketValue.subtract(purchaseValue, mathContext);
    PortfolioHolding portfolioHolding = new PortfolioHolding();
    portfolioHolding.setSecurityIds(List.of(securityId));
    portfolioHolding.setQuantity(quantity);
    portfolioHolding.setPurchaseValueAbsolute(purchaseValue);
    portfolioHolding.setMarketValueAbsolute(marketValue);
    portfolioHolding.setReturnAbsolute(returnAbsolute);
    setReturnRelative(portfolioHolding);
    return portfolioHolding;
  }

  private void setReturnRelative(PortfolioHolding portfolioHolding) {
    portfolioHolding.setReturnRelative(
        ratioOf(portfolioHolding.getReturnAbsolute(), portfolioHolding.getPurchaseValueAbsolute(), mathContext));
  }

  private void setDisplayNames(List<PortfolioHolding> portfolioHoldings) {
    Set<Long> securityIds = portfolioHoldings.stream().map(p -> p.getSecurityIds().getFirst()).collect(Collectors.toSet());
    Map<Long, String> securityNames = securityService.getNamesById(securityIds);
    for (PortfolioHolding portfolioHolding : portfolioHoldings) {
      portfolioHolding.setDisplayName(securityNames.get(portfolioHolding.getSecurityIds().getFirst()));
    }
  }

  /**
   * Consolidates the given {@link PortfolioHolding}s. Requirement: Each {@link PortfolioHolding#getSecurityIds()} contains
   * exactly one ID, i.e. the holdings have not previously been consolidated.
   */
  private List<PortfolioHolding> consolidatePortfolioHoldings(List<PortfolioHolding> portfolioHoldings) {
    List<PortfolioHolding> consolidated = new ArrayList<>(portfolioHoldings.size());
    Set<Long> securityIds = portfolioHoldings.stream().map(p -> p.getSecurityIds().getFirst()).collect(Collectors.toSet());
    Map<Long, String> securityNames = securityService.getNamesById(securityIds);
    Map<Long, SecurityGroup> securityGroups = securityGroupService.getSecurityGroupsBySecurityId();
    Map<Long, PortfolioHolding> consolidatedHoldings = new HashMap<>();
    securityIds.retainAll(securityGroups.keySet());
    SecurityGroup securityGroup;
    PortfolioHolding consolidatedHolding;

    for (PortfolioHolding portfolioHolding : portfolioHoldings) {
      securityGroup = securityGroups.get(portfolioHolding.getSecurityIds().getFirst());
      if (securityGroup == null) {
        consolidated.add(portfolioHolding);
        portfolioHolding.setDisplayName(securityNames.get(portfolioHolding.getSecurityIds().getFirst()));
      } else {
        consolidatedHolding = consolidatedHoldings.get(securityGroup.getId());
        if (consolidatedHolding == null) {
          consolidatedHolding = portfolioHolding;
          consolidated.add(consolidatedHolding);
          consolidatedHoldings.put(securityGroup.getId(), consolidatedHolding);
          consolidatedHolding.setSecurityIds(new LinkedList<>(consolidatedHolding.getSecurityIds()));
          consolidatedHolding.setSecurityGroupId(securityGroup.getId());
          consolidatedHolding.setDisplayName(securityGroup.getName());
        } else {
          consolidate(consolidatedHolding, portfolioHolding);
        }
      }
    }

    for (PortfolioHolding portfolioHolding : consolidatedHoldings.values()) {
      if (portfolioHolding.getSecurityIds().size() == 1) {
        portfolioHolding.setDisplayName(securityNames.get(portfolioHolding.getSecurityIds().getFirst()));
      }
    }

    return consolidated;
  }

  private void consolidate(PortfolioHolding target, PortfolioHolding source) {
    List<Long> targetSecurityIds = target.getSecurityIds();
    List<Long> otherSecurityIds = source.getSecurityIds();
    for (long securityId : otherSecurityIds) {
      if (!targetSecurityIds.contains(securityId)) {
        targetSecurityIds.add(securityId);
      }
    }

    BiFunction<BigDecimal, BigDecimal, BigDecimal> add = (targetValue, sourceValue) -> {
      BigDecimal targetNotNull = targetValue != null ? targetValue : ZERO;
      BigDecimal sourceNotNull = sourceValue != null ? sourceValue : ZERO;
      return targetNotNull.add(sourceNotNull, mathContext);
    };

    target.setQuantity(add.apply(target.getQuantity(), source.getQuantity()));
    target.setPurchaseValueAbsolute(add.apply(target.getPurchaseValueAbsolute(), source.getPurchaseValueAbsolute()));
    target.setPurchaseValueRelative(add.apply(target.getPurchaseValueRelative(), source.getPurchaseValueRelative()));
    target.setMarketValueAbsolute(add.apply(target.getMarketValueAbsolute(), source.getMarketValueAbsolute()));
    target.setMarketValueRelative(add.apply(target.getMarketValueRelative(), source.getMarketValueRelative()));
    target.setReturnAbsolute(target.getMarketValueAbsolute().subtract(target.getPurchaseValueAbsolute(), mathContext));
    setReturnRelative(target);
  }

  private PortfolioComposition toPortfolioComposition(List<PortfolioHolding> holdings) {
    PortfolioComposition portfolioComposition = new PortfolioComposition();
    portfolioComposition.setPurchaseValueAbsolute(ZERO);
    portfolioComposition.setMarketValueAbsolute(ZERO);
    for (PortfolioHolding portfolioHolding : holdings) {
      portfolioComposition.setPurchaseValueAbsolute(
          portfolioComposition.getPurchaseValueAbsolute().add(portfolioHolding.getPurchaseValueAbsolute(), mathContext));
      portfolioComposition.setMarketValueAbsolute(
          portfolioComposition.getMarketValueAbsolute().add(portfolioHolding.getMarketValueAbsolute(), mathContext));
    }
    portfolioComposition.setReturnAbsolute(
        portfolioComposition.getMarketValueAbsolute().subtract(portfolioComposition.getPurchaseValueAbsolute(), mathContext));
    portfolioComposition.setReturnRelative(
        ratioOf(portfolioComposition.getReturnAbsolute(), portfolioComposition.getPurchaseValueAbsolute(), mathContext));
    portfolioComposition.setHoldings(holdings);
    return portfolioComposition;
  }
  @AllArgsConstructor
  private static class ShareBatch {

    BigDecimal remainingShares;
    BigDecimal pricePerShare;
  }
}
