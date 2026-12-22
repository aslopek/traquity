package de.as.traquity.portfolio.returns;

import static de.as.traquity.common.arithmetic.MathFunctions.ratioOf;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.BUY;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.DIVIDEND;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.SELL;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.SPECIAL_DIVIDEND;
import static de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto.TAX;
import static java.math.BigDecimal.ZERO;
import static java.time.DayOfWeek.SATURDAY;
import static java.time.DayOfWeek.SUNDAY;

import de.as.traquity.common.arithmetic.XirrFunction;
import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.portfolio.PortfolioService;
import de.as.traquity.portfolio.transaction.CashFlowTransactionComparator;
import de.as.traquity.portfolio.transaction.Transaction;
import de.as.traquity.portfolio.transaction.TransactionService;
import de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto;
import de.as.traquity.price.security.historical.HistoricalSecurityPriceService;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.math3.analysis.solvers.BrentSolver;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class PortfolioReturnsServiceImpl implements PortfolioReturnsService {

  private final PortfolioService portfolioService;
  private final TransactionService transactionService;
  private final HistoricalSecurityPriceService historicalSecurityPriceService;
  private final MathContext mathContext;
  private final Clock clock;

  @Override
  public PortfolioReturns getPortfolioReturns(Set<Long> portfolioIds) throws BadRequestException, NotFoundException {
    List<PortfolioValue> portfolioValues = getPortfolioValue(portfolioIds);
    PortfolioReturns portfolioReturns = new PortfolioReturns();
    portfolioReturns.setValues(portfolioValues);

    if (portfolioValues.size() < 2) {
      portfolioReturns.setExtendedInternalRateOfReturn(ZERO);
    } else {
      portfolioReturns.setExtendedInternalRateOfReturn(getExtendedRateOfInternalReturn(portfolioValues));
    }

    return portfolioReturns;
  }

  private List<PortfolioValue> getPortfolioValue(Set<Long> portfolioIds) throws BadRequestException, NotFoundException {
    String currency = getCurrency(portfolioIds);
    List<Transaction> transactions = transactionService.getTransactions(portfolioIds,
        Set.of(BUY, SELL, DIVIDEND, SPECIAL_DIVIDEND, TAX));
    if (transactions.isEmpty()) {
      return List.of();
    }

    final LocalDate firstDate = transactions.getFirst().getDate();
    final LocalDate lastDate = LocalDate.now(clock);
    if (firstDate.isAfter(lastDate)) {
      return List.of();
    }

    List<PortfolioValue> result = new ArrayList<>((int) ChronoUnit.DAYS.between(firstDate, lastDate));
    initializePortfolioValues(result, firstDate, lastDate);
    if (result.isEmpty()) {
      // e.g. the first transaction is on a weekend and no trading day has passed yet
      return List.of();
    }

    int transactionIndex = calculateDay(new PortfolioValue(result.getFirst().getDate()), result.getFirst(), transactions, 0);

    for (int i = 1; i < result.size(); i++) {
      transactionIndex = calculateDay(result.get(i - 1), result.get(i), transactions, transactionIndex);
    }

    calculatePerformances(result, currency);
    removeDuplicateLastDay(result);
    return result;
  }

  private BigDecimal getExtendedRateOfInternalReturn(List<PortfolioValue> portfolioValues) throws BadRequestException, NotFoundException {
    if (portfolioValues == null || portfolioValues.size() < 2) {
      return ZERO;
    }

    List<BigDecimal> cashFlows = new ArrayList<>(portfolioValues.size());
    List<LocalDate> cashFlowDates = new ArrayList<>(portfolioValues.size());
    BigDecimal previousInvestedCapital = ZERO;
    PortfolioValue current = portfolioValues.getFirst();

    for (PortfolioValue portfolioValue : portfolioValues) {
      current = portfolioValue;
      cashFlowDates.add(current.getDate());
      cashFlows.add(previousInvestedCapital.subtract(current.getInvestedCapital(), mathContext));
      previousInvestedCapital = current.getInvestedCapital();
    }

    BigDecimal liquidationValue = current.getAbsoluteValue().add(current.getCashPosition(), mathContext);
    XirrFunction xirrFunction = new XirrFunction(cashFlows, cashFlowDates, liquidationValue, mathContext);
    BrentSolver solver = new BrentSolver(1e-10, 1e-14);
    double xirr;
    try {
      xirr = solver.solve(1000, xirrFunction, -0.999, 10.0);
    } catch (Exception e) {
      log.warn("XIRR did not converge, falling back to 0.0", e);
      xirr = 0.0;
    }

    return BigDecimal.valueOf(xirr);
  }

  private String getCurrency(Set<Long> portfolioIds) throws BadRequestException {
    String currency = null;
    for (Long portfolioId : portfolioIds) {
      if (currency == null) {
        currency = portfolioService.getPortfolio(portfolioId).getCurrency();
      } else if (!currency.equals(portfolioService.getPortfolio(portfolioId).getCurrency())) {
        throw new BadRequestException();
      }
    }
    return currency;
  }

  private void initializePortfolioValues(List<PortfolioValue> portfolioValues, LocalDate firstDate, LocalDate lastDate) {
    LocalDate date = firstDate;
    final LocalDate lastDateExclusive = lastDate.plusDays(1);
    DayOfWeek dayOfWeek;

    while (date.isBefore(lastDateExclusive)) {
      dayOfWeek = date.getDayOfWeek();
      if (dayOfWeek == SATURDAY || dayOfWeek == SUNDAY) {
        date = date.plusDays(1);
        continue;
      }

      portfolioValues.add(new PortfolioValue(date));
      date = date.plusDays(1);
    }
  }

  private int calculateDay(PortfolioValue previousDay, PortfolioValue dayToBeCalculated, List<Transaction> transactions, int fromIndex) {
    final LocalDate date = dayToBeCalculated.getDate();
    List<Transaction> relevantTransactions = new ArrayList<>();

    int index = fromIndex;
    while (index < transactions.size() && !transactions.get(index).getDate().isAfter(date)) {
      relevantTransactions.add(transactions.get(index));
      index++;
    }
    relevantTransactions.sort(new CashFlowTransactionComparator());

    BigDecimal investedCapital = previousDay.getInvestedCapital();
    BigDecimal cashPosition = previousDay.getCashPosition();
    Map<Long, BigDecimal> positions = new HashMap<>(previousDay.getPositions());

    TransactionTypeDto transactionType;
    BigDecimal positionSize;
    BigDecimal cashPositionDifference;
    long securityId;

    for (Transaction transaction : relevantTransactions) {
      transactionType = transaction.getTransactionType();
      securityId = transaction.getSecurityId();

      // adjust position size
      if (transactionType == BUY || transactionType == SELL) {
        positionSize = positions.getOrDefault(securityId, ZERO);

        if (transactionType == BUY) {
          positionSize = positionSize.add(transaction.getCountForArithmeticOperations(), mathContext);
        } else {
          positionSize = positionSize.subtract(transaction.getCountForArithmeticOperations(), mathContext);
        }

        if (positionSize.compareTo(ZERO) == 0) {
          positions.remove(securityId);
        } else {
          positions.put(securityId, positionSize);
        }
      }

      // adjust cashPosition and investedCapital
      if (transactionType == SELL || transactionType == DIVIDEND || transactionType == SPECIAL_DIVIDEND) {
        cashPosition = cashPosition.add(transaction.getNetValue(mathContext), mathContext);
      } else {
        cashPositionDifference = cashPosition.subtract(transaction.getNetValue(mathContext), mathContext);

        if (cashPositionDifference.compareTo(ZERO) > 0) {
          cashPosition = cashPositionDifference;
        } else {
          // cashPosition <= transaction's net value
          cashPosition = ZERO;
          investedCapital = investedCapital.subtract(cashPositionDifference, mathContext); // subtracting a negative number increases investedCapital
        }
      }
    }

    dayToBeCalculated.setInvestedCapital(investedCapital);
    dayToBeCalculated.setCashPosition(cashPosition);
    dayToBeCalculated.setPositions(positions);
    return index;
  }

  private void calculatePerformances(List<PortfolioValue> portfolioValues, String currency) {
    if (portfolioValues.isEmpty()) {
      return;
    }

    Map<Long, Map<LocalDate, BigDecimal>> pricesBySecurity = new HashMap<>();
    BigDecimal sharePrice;
    BigDecimal positionSize;
    LocalDate date;
    long securityId;

    for (PortfolioValue current : portfolioValues) {
      // iterate over the days
      date = current.getDate();

      for (Map.Entry<Long, BigDecimal> position : current.getPositions().entrySet()) {
        // iterate over each position of the given day
        securityId = position.getKey();

        if (!pricesBySecurity.containsKey(securityId)) {
          Map<LocalDate, BigDecimal> dailyPrices;
          try {
            dailyPrices = historicalSecurityPriceService.getDailyPrices(securityId, date, currency).prices();
          } catch (RuntimeException e) {
            dailyPrices = Map.of();
          }
          pricesBySecurity.put(securityId, dailyPrices);
        }

        sharePrice = pricesBySecurity.get(securityId).getOrDefault(date, ZERO);

        positionSize = sharePrice.multiply(position.getValue(), mathContext);
        current.setAbsoluteValue(current.getAbsoluteValue().add(positionSize, mathContext));
      }

      // calculate absolute and relative performance
      current.setPerformanceAbsolute(current.getAbsoluteValue().subtract(current.getInvestedCapital(), mathContext));
      // a ratio to a negative invested capital has no meaning
      if (current.getInvestedCapital().signum() >= 0) {
        current.setPerformanceRelative(ratioOf(current.getPerformanceAbsolute(), current.getInvestedCapital(), mathContext));
      }
    }
  }

  private void removeDuplicateLastDay(List<PortfolioValue> portfolioValues) {
    if (portfolioValues.size() < 2) {
      return;
    }

    PortfolioValue last = portfolioValues.getLast();
    PortfolioValue secondToLast = portfolioValues.get(portfolioValues.size() - 2);
    if (last.getAbsoluteValue().compareTo(secondToLast.getAbsoluteValue()) == 0
        && last.getInvestedCapital().compareTo(secondToLast.getInvestedCapital()) == 0
        && last.getCashPosition().compareTo(secondToLast.getCashPosition()) == 0) {
      portfolioValues.removeLast();
    }
  }
}
