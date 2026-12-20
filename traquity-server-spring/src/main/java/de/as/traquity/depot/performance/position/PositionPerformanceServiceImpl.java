package de.as.traquity.depot.performance.position;

import static de.as.traquity.common.arithmetic.MathFunctions.ratioOf;
import static de.as.traquity.depot.transaction.api.model.TransactionTypeDto.BUY;
import static de.as.traquity.depot.transaction.api.model.TransactionTypeDto.DIVIDEND;
import static de.as.traquity.depot.transaction.api.model.TransactionTypeDto.SELL;
import static de.as.traquity.depot.transaction.api.model.TransactionTypeDto.SPECIAL_DIVIDEND;
import static de.as.traquity.depot.transaction.api.model.TransactionTypeDto.TAX;
import static java.math.BigDecimal.ZERO;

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
    NavigableMap<LocalDate, BigDecimal> cashFlows = new TreeMap<>();

    transactionService.forEachTransaction(depotIds, securityIds, ALL_TYPES, transaction -> {
      accumulate(performance, transaction);
      updateOpenLots(openLots, transaction);
      cashFlows.merge(transaction.getDate(), cashFlowOf(transaction), (a, b) -> a.add(b, mathContext));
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

    if (!cashFlows.isEmpty()) {
      performance.setFirstTransactionDate(cashFlows.firstKey());
      performance.setValuationDate(heldShares.isEmpty() ? cashFlows.lastKey() : LocalDate.now(clock));
      performance.setExtendedInternalRateOfReturn(
          extendedInternalRateOfReturn(cashFlows, performance.getCurrentSizeAbsolute(), performance.getValuationDate()));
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

  private void updateOpenLots(Map<LotKey, Deque<BigDecimal>> openLots, Transaction transaction) {
    TransactionTypeDto type = transaction.getTransactionType();
    if (type != BUY && type != SELL) {
      return;
    }

    LotKey key = new LotKey(transaction.getDepotId(), transaction.getSecurityId());
    Deque<BigDecimal> lots = openLots.computeIfAbsent(key, id -> new LinkedList<>());
    BigDecimal shares = transaction.getCountForArithmeticOperations();
    if (type == BUY) {
      if (shares.compareTo(ZERO) != 0) {
        lots.addLast(shares);
      }
      return;
    }

    while (shares.compareTo(ZERO) > 0 && !lots.isEmpty()) {
      BigDecimal remainingShares = lots.removeFirst();
      if (remainingShares.compareTo(shares) <= 0) {
        shares = shares.subtract(remainingShares, mathContext);
      } else {
        lots.addFirst(remainingShares.subtract(shares, mathContext));
        shares = ZERO;
      }
    }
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

  private BigDecimal extendedInternalRateOfReturn(NavigableMap<LocalDate, BigDecimal> cashFlows, BigDecimal currentSize,
                                                  LocalDate valuationDate) {
    NavigableMap<LocalDate, BigDecimal> flows = new TreeMap<>(cashFlows);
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

  private record LotKey(Long depotId, Long securityId) {}
}
