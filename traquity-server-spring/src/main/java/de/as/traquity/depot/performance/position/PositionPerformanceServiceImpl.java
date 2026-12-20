package de.as.traquity.depot.performance.position;

import static de.as.traquity.common.arithmetic.MathFunctions.ratioOf;
import static de.as.traquity.depot.transaction.api.model.TransactionTypeDto.BUY;
import static de.as.traquity.depot.transaction.api.model.TransactionTypeDto.DIVIDEND;
import static de.as.traquity.depot.transaction.api.model.TransactionTypeDto.SELL;
import static de.as.traquity.depot.transaction.api.model.TransactionTypeDto.SPECIAL_DIVIDEND;
import static de.as.traquity.depot.transaction.api.model.TransactionTypeDto.TAX;
import static java.math.BigDecimal.ZERO;

import de.as.traquity.common.arithmetic.TtwrorFunction;
import de.as.traquity.common.arithmetic.XirrFunction;
import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.depot.DepotService;
import de.as.traquity.depot.transaction.Transaction;
import de.as.traquity.depot.transaction.TransactionService;
import de.as.traquity.depot.transaction.api.model.TransactionTypeDto;
import de.as.traquity.price.security.historical.HistoricalSecurityPrice;
import de.as.traquity.price.security.historical.HistoricalSecurityPriceService;
import de.as.traquity.security.SecurityService;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Deque;
import java.util.HashMap;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.Set;
import java.util.TreeMap;
import lombok.RequiredArgsConstructor;
import org.apache.commons.math3.analysis.solvers.BrentSolver;
import org.apache.commons.math3.exception.NoBracketingException;
import org.apache.commons.math3.exception.TooManyEvaluationsException;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class PositionPerformanceServiceImpl implements PositionPerformanceService {

  private static final Set<TransactionTypeDto> ALL_TYPES = Set.of(BUY, SELL, DIVIDEND, SPECIAL_DIVIDEND, TAX);
  private static final Set<TransactionTypeDto> INFLOW_TYPES = Set.of(SELL, DIVIDEND, SPECIAL_DIVIDEND);

  private final DepotService depotService;
  private final SecurityService securityService;
  private final TransactionService transactionService;
  private final HistoricalSecurityPriceService historicalSecurityPriceService;
  private final MathContext mathContext;
  private final Clock clock;

  @Override
  public PositionPerformance getPositionPerformance(Set<Long> depotIds, Set<Long> securityIds)
      throws BadRequestException, NotFoundException {
    if (depotIds == null || depotIds.isEmpty() || (securityIds != null && securityIds.isEmpty())) {
      throw new BadRequestException();
    }
    if (!depotService.depotsHaveSameCurrency(depotIds)) {
      throw new BadRequestException();
    }
    if (securityIds != null && !securityService.securitiesExist(securityIds)) {
      throw new NotFoundException();
    }

    String currency = depotService.getDepot(depotIds.iterator().next()).getCurrency();
    PositionPerformance performance = new PositionPerformance();
    performance.setCurrency(currency);

    Map<LotKey, Deque<BigDecimal>> openLots = new HashMap<>();
    NavigableMap<LocalDate, TransactionDay> transactionDays = new TreeMap<>();
    Map<Long, LocalDate> firstHoldingDates = new HashMap<>();

    transactionService.forEachTransaction(depotIds, securityIds, ALL_TYPES, transaction -> {
      accumulate(performance, transaction);
      BigDecimal shareChange = updateOpenLots(openLots, transaction);
      transactionDays.computeIfAbsent(transaction.getDate(), date -> new TransactionDay())
          .add(transaction, cashFlowOf(transaction), shareChange, mathContext);
      if (shareChange.signum() != 0) {
        firstHoldingDates.putIfAbsent(transaction.getSecurityId(), transaction.getDate());
      }
    });

    Map<Long, BigDecimal> heldShares = new HashMap<>();
    for (Map.Entry<LotKey, Deque<BigDecimal>> entry : openLots.entrySet()) {
      for (BigDecimal remainingShares : entry.getValue()) {
        heldShares.merge(entry.getKey().securityId(), remainingShares, (a, b) -> a.add(b, mathContext));
      }
    }
    performance.setCurrentSizeAbsolute(currentSizeAbsoluteOf(heldShares, currency));

    performance.setNetCashFlow(performance.getBuysGross()
        .add(performance.getSellsGross(), mathContext)
        .add(performance.getDividendsGross(), mathContext)
        .add(performance.getTaxes(), mathContext)
        .add(performance.getFees(), mathContext));
    performance.setCostBasis(performance.getBuysGross()
        .add(performance.getTaxes(), mathContext)
        .add(performance.getFees(), mathContext)
        .negate());
    performance.setPerformanceAbsolute(performance.getNetCashFlow()
        .add(performance.getCurrentSizeAbsolute(), mathContext));
    // a ratio to a negative cost basis has no meaning
    if (performance.getCostBasis().signum() >= 0) {
      performance.setPerformanceRelative(ratioOf(performance.getPerformanceAbsolute(), performance.getCostBasis(), mathContext));
    }

    if (!transactionDays.isEmpty()) {
      LocalDate firstTransactionDate = transactionDays.firstKey();
      LocalDate valuationDate = heldShares.isEmpty() ? transactionDays.lastKey() : LocalDate.now(clock);
      performance.setFirstTransactionDate(firstTransactionDate);
      performance.setValuationDate(valuationDate);
      performance.setExtendedInternalRateOfReturn(
          extendedInternalRateOfReturn(transactionDays, performance.getCurrentSizeAbsolute(), valuationDate));

      List<TtwrorFunction.Period> periods = ttwrorPeriods(transactionDays, pricesOf(firstHoldingDates, currency));
      if (!heldShares.isEmpty()) {
        periods.add(new TtwrorFunction.Period(periods.getLast().endValue(), ZERO, performance.getCurrentSizeAbsolute(), ZERO, true));
      }
      TtwrorFunction ttwrorFunction = new TtwrorFunction(periods, mathContext);
      performance.setTrueTimeWeightedRateOfReturn(ttwrorFunction.value());
      performance.setTrueTimeWeightedRateOfReturnAnnualized(ttwrorFunction.annualizedValue(firstTransactionDate, valuationDate));
    }

    return performance;
  }

  private void accumulate(PositionPerformance performance, Transaction transaction) {
    BigDecimal grossValue = transaction.getGrossValue();
    BigDecimal tax = transaction.getTax() == null ? ZERO : transaction.getTax();
    BigDecimal fee = transaction.getFee() == null ? ZERO : transaction.getFee();

    switch (transaction.getTransactionType()) {
      case BUY -> performance.setBuysGross(performance.getBuysGross().subtract(grossValue, mathContext));
      case SELL -> performance.setSellsGross(performance.getSellsGross().add(grossValue, mathContext));
      case DIVIDEND, SPECIAL_DIVIDEND -> performance.setDividendsGross(performance.getDividendsGross().add(grossValue, mathContext));
      case TAX -> performance.setTaxes(performance.getTaxes().subtract(grossValue, mathContext));
    }
    performance.setTaxes(performance.getTaxes().subtract(tax, mathContext));
    performance.setFees(performance.getFees().subtract(fee, mathContext));
  }

  /**
   * Opens a lot for a BUY, or consumes the oldest lots of the transaction's depot and security for a SELL.
   *
   * @param openLots    the remaining shares of every open lot, oldest first, by depot and security
   * @param transaction the transaction to apply
   * @return the change in shares held: the shares bought, the negated shares a SELL consumed, which are never more than were held,
   *     {@code 0} for any other transaction type
   */
  private BigDecimal updateOpenLots(Map<LotKey, Deque<BigDecimal>> openLots, Transaction transaction) {
    TransactionTypeDto type = transaction.getTransactionType();
    if (type != BUY && type != SELL) {
      return ZERO;
    }

    LotKey key = new LotKey(transaction.getDepotId(), transaction.getSecurityId());
    Deque<BigDecimal> lots = openLots.computeIfAbsent(key, id -> new LinkedList<>());
    BigDecimal shares = transaction.getCountForArithmeticOperations();
    if (type == BUY) {
      if (shares.compareTo(ZERO) != 0) {
        lots.addLast(shares);
      }
      return shares;
    }

    BigDecimal unsoldShares = shares;
    while (unsoldShares.compareTo(ZERO) > 0 && !lots.isEmpty()) {
      BigDecimal remainingShares = lots.removeFirst();
      if (remainingShares.compareTo(unsoldShares) <= 0) {
        unsoldShares = unsoldShares.subtract(remainingShares, mathContext);
      } else {
        lots.addFirst(remainingShares.subtract(unsoldShares, mathContext));
        unsoldShares = ZERO;
      }
    }
    return unsoldShares.subtract(shares, mathContext);
  }

  private BigDecimal currentSizeAbsoluteOf(Map<Long, BigDecimal> heldShares, String currency) {
    Map<Long, HistoricalSecurityPrice> latestPrices = historicalSecurityPriceService.getLatestPrices(heldShares.keySet(), currency);
    BigDecimal currentSizeAbsolute = ZERO;
    for (Map.Entry<Long, BigDecimal> entry : heldShares.entrySet()) {
      HistoricalSecurityPrice latestPrice = latestPrices.get(entry.getKey());
      // shares without a price count as worth nothing
      if (latestPrice == null) {
        continue;
      }
      currentSizeAbsolute = currentSizeAbsolute.add(entry.getValue().multiply(latestPrice.getPrice(), mathContext), mathContext);
    }
    return currentSizeAbsolute;
  }

  private BigDecimal cashFlowOf(Transaction transaction) {
    BigDecimal netValue = transaction.getNetValue(mathContext);
    return INFLOW_TYPES.contains(transaction.getTransactionType()) ? netValue : netValue.negate();
  }

  private BigDecimal extendedInternalRateOfReturn(NavigableMap<LocalDate, TransactionDay> transactionDays, BigDecimal currentSize,
                                                  LocalDate valuationDate) {
    NavigableMap<LocalDate, BigDecimal> flows = new TreeMap<>();
    transactionDays.forEach((date, day) -> flows.put(date, day.moneyOut.subtract(day.moneyIn, mathContext)));
    flows.merge(valuationDate, currentSize, (a, b) -> a.add(b, mathContext));
    flows.values().removeIf(flow -> flow.signum() == 0);
    // with money moving on fewer than two dates, either no rate or every rate solves the equation
    if (flows.size() < 2) {
      return null;
    }

    // the current size is one of the flows, so nothing is left to liquidate
    XirrFunction xirrFunction = new XirrFunction(new ArrayList<>(flows.values()), new ArrayList<>(flows.keySet()), ZERO, mathContext);
    try {
      return BigDecimal.valueOf(new BrentSolver(1e-10, 1e-14).solve(1000, xirrFunction, -0.999, 10.0));
    } catch (NoBracketingException | TooManyEvaluationsException e) {
      return null;
    }
  }

  private Map<Long, NavigableMap<LocalDate, BigDecimal>> pricesOf(Map<Long, LocalDate> firstHoldingDates, String currency) {
    Map<Long, NavigableMap<LocalDate, BigDecimal>> prices = new HashMap<>();

    firstHoldingDates.forEach((securityId, firstHoldingDate) -> {
      NavigableMap<LocalDate, BigDecimal> pricesByDate = new TreeMap<>();

      for (HistoricalSecurityPrice price : historicalSecurityPriceService.getPricesInEffectFrom(securityId, firstHoldingDate, currency)) {
        pricesByDate.put(price.getDate(), price.getPrice());

      }

      prices.put(securityId, pricesByDate);
    });
    return prices;
  }

  private List<TtwrorFunction.Period> ttwrorPeriods(NavigableMap<LocalDate, TransactionDay> transactionDays,
                                                    Map<Long, NavigableMap<LocalDate, BigDecimal>> prices) {
    List<TtwrorFunction.Period> periods = new ArrayList<>();
    Map<Long, BigDecimal> heldShares = new HashMap<>();

    for (Map.Entry<LocalDate, TransactionDay> entry : transactionDays.entrySet()) {
      LocalDate date = entry.getKey();
      TransactionDay day = entry.getValue();
      boolean held = !heldShares.isEmpty();
      BigDecimal startValue = marketValueOfShares(heldShares, prices, date.minusDays(1));

      if (!periods.isEmpty()) {
        periods.add(new TtwrorFunction.Period(periods.getLast().endValue(), ZERO, startValue, ZERO, held));
      }

      day.shareChanges.forEach((securityId, change) -> {
        BigDecimal shares = heldShares.getOrDefault(securityId, ZERO).add(change, mathContext);

        if (shares.signum() == 0) {
          heldShares.remove(securityId);
        } else {
          heldShares.put(securityId, shares);
        }
      });

      BigDecimal endValue = marketValueOfShares(heldShares, prices, date);
      periods.add(new TtwrorFunction.Period(startValue, day.moneyIn, endValue, day.moneyOut, held || day.buy));
    }
    return periods;
  }

  private BigDecimal marketValueOfShares(Map<Long, BigDecimal> heldShares, Map<Long, NavigableMap<LocalDate, BigDecimal>> prices,
                                         LocalDate date) {
    BigDecimal value = ZERO;

    for (Map.Entry<Long, BigDecimal> entry : heldShares.entrySet()) {
      Map.Entry<LocalDate, BigDecimal> price = prices.get(entry.getKey()).floorEntry(date);
      // shares without a price count do not contribute to the total value
      if (price != null) {
        value = value.add(entry.getValue().multiply(price.getValue(), mathContext), mathContext);
      }
    }

    return value;
  }

  private record LotKey(Long depotId, Long securityId) {}

  /** The money moved and the shares changed on one transaction date. */
  private static final class TransactionDay {

    private final Map<Long, BigDecimal> shareChanges = new HashMap<>();
    private BigDecimal moneyIn = ZERO;
    private BigDecimal moneyOut = ZERO;
    private boolean buy;

    /**
     * Adds a transaction of this date. Money paid to the investor counts as paid out, money paid by the investor as put in, whatever the
     * transaction type.
     *
     * @param transaction the transaction to add
     * @param cashFlow    the transaction's cash flow, positive for money paid to the investor
     * @param shareChange the change in shares held the transaction causes
     * @param mathContext the precision to add with
     */
    private void add(Transaction transaction, BigDecimal cashFlow, BigDecimal shareChange, MathContext mathContext) {
      if (cashFlow.signum() > 0) {
        moneyOut = moneyOut.add(cashFlow, mathContext);
      } else {
        moneyIn = moneyIn.subtract(cashFlow, mathContext);
      }
      if (shareChange.signum() != 0) {
        shareChanges.merge(transaction.getSecurityId(), shareChange, (a, b) -> a.add(b, mathContext));
      }

      buy |= transaction.getTransactionType() == BUY;
    }
  }
}
