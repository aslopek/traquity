package de.as.traquity.portfolio.dividend;

import static de.as.traquity.common.arithmetic.MathFunctions.ratioOf;
import static java.math.BigDecimal.ZERO;
import static java.time.temporal.ChronoUnit.DAYS;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.configuration.securitygroup.SecurityGroup;
import de.as.traquity.configuration.securitygroup.SecurityGroupService;
import de.as.traquity.portfolio.PortfolioService;
import de.as.traquity.portfolio.dividend.api.model.DividendDto;
import de.as.traquity.portfolio.dividend.api.model.DividendYieldDto;
import de.as.traquity.portfolio.dividend.api.model.DividendsByMonthDto;
import de.as.traquity.portfolio.dividend.api.model.DividendsByQuarterDto;
import de.as.traquity.portfolio.dividend.api.model.DividendsByYearDto;
import de.as.traquity.portfolio.dividend.api.model.DividendsDto;
import de.as.traquity.portfolio.position.PortfolioPosition;
import de.as.traquity.portfolio.position.PortfolioPositionService;
import de.as.traquity.portfolio.position.PositionKey;
import de.as.traquity.portfolio.transaction.Transaction;
import de.as.traquity.portfolio.transaction.TransactionService;
import de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto;
import de.as.traquity.security.SecurityService;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.BiConsumer;
import java.util.function.Consumer;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
class DividendServiceImpl implements DividendService {

  private static final List<Integer> QUARTERS = List.of(1, 2, 3, 4);
  private static final List<Integer> MONTHS = List.of(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12);
  private static final Comparator<DividendYieldDto> DIVIDEND_YIELD_ORDER = new DividendYieldComparator();

  private final Clock clock;
  private final PortfolioService portfolioService;
  private final PortfolioPositionService portfolioPositionService;
  private final TransactionService transactionService;
  private final SecurityGroupService securityGroupService;
  private final SecurityService securityService;
  private final MathContext mathContext;
  private final DividendMapper dividendMapper;

  @Override
  public DividendsDto getDividends(Set<Long> portfolioIds, boolean includeSpecialDividends) throws BadRequestException {
    validatePortfolioIds(portfolioIds);
    final Set<TransactionTypeDto> dividendTypes;
    if (includeSpecialDividends) {
      dividendTypes = Set.of(TransactionTypeDto.DIVIDEND, TransactionTypeDto.SPECIAL_DIVIDEND);
    } else {
      dividendTypes = Set.of(TransactionTypeDto.DIVIDEND);
    }

    List<Transaction> transactions = transactionService.getTransactions(portfolioIds, dividendTypes);
    Map<Long, List<Transaction>> dividendsBySecurityId = new HashMap<>();
    Map<Integer, List<Dividend>> byYear = new HashMap<>();
    Map<Integer, Map<Integer, List<Dividend>>> byQuarter = new HashMap<>();
    Map<Integer, Map<Integer, List<Dividend>>> byMonth = new HashMap<>();
    aggregateDividends(transactions, dividendsBySecurityId, byYear, byQuarter, byMonth);

    DividendsDto dividends = new DividendsDto();
    dividends.setByYear(new LinkedList<>());
    dividends.setByQuarter(new LinkedList<>());
    dividends.setByMonth(new LinkedList<>());
    dividends.setDividendYield(calculateDividendYields(portfolioIds, dividendsBySecurityId));

    List<Integer> years = new ArrayList<>(byYear.keySet());
    Collections.sort(years);
    List<Dividend> dividendPayments;

    for (Integer year : years) {
      dividendPayments = byYear.get(year);
      dividends.getByYear().add(getDividendsByYear(year, dividendPayments));
      for (Integer quarter : QUARTERS) {
        if (!byQuarter.containsKey(year) || !byQuarter.get(year).containsKey(quarter)) {
          dividendPayments = List.of();
        } else {
          dividendPayments = byQuarter.get(year).get(quarter);
        }
        dividends.getByQuarter().add(getDividendsByQuarter(year, quarter, dividendPayments));
      }

      for (Integer month : MONTHS) {
        if (!byMonth.containsKey(year) || !byMonth.get(year).containsKey(month)) {
          dividendPayments = List.of();
        } else {
          dividendPayments = byMonth.get(year).get(month);
        }
        dividends.getByMonth().add(getDividendsByMonth(year, month, dividendPayments));
      }
    }

    setDisplayNames(dividends);
    return dividends;
  }

  private void aggregateDividends(List<Transaction> transactions, Map<Long, List<Transaction>> dividendsBySecurity,
                                  Map<Integer, List<Dividend>> byYear,
                                  Map<Integer, Map<Integer, List<Dividend>>> byQuarter, Map<Integer, Map<Integer,
      List<Dividend>>> byMonth) {
    Map<Long, SecurityGroup> securityGroups = securityGroupService.getSecurityGroupsBySecurityId();
    int year, quarter, month;

    for (Transaction transaction : transactions) {
      if (!dividendsBySecurity.containsKey(transaction.getSecurityId())) {
        dividendsBySecurity.put(transaction.getSecurityId(), new LinkedList<>());
      }
      dividendsBySecurity.get(transaction.getSecurityId()).add(transaction);

      year = transaction.getYear();
      quarter = transaction.getQuarter();
      month = transaction.getMonth();

      if (!byYear.containsKey(transaction.getYear())) {
        byYear.put(year, new LinkedList<>());
        byQuarter.put(year, new HashMap<>());
        byMonth.put(year, new HashMap<>());
      }
      if (!byQuarter.get(year).containsKey(quarter)) {
        byQuarter.get(year).put(quarter, new LinkedList<>());
      }
      if (!byMonth.get(year).containsKey(month)) {
        byMonth.get(year).put(month, new LinkedList<>());
      }

      byYear.get(year).add(getDividend(transaction, securityGroups));
      byQuarter.get(year).get(quarter).add(getDividend(transaction, securityGroups));
      byMonth.get(year).get(month).add(getDividend(transaction, securityGroups));
    }

    List<Dividend> dividends;
    for (Integer y : byYear.keySet()) {
      dividends = byYear.get(y);
      dividends = consolidateDividendsBySecurityGroup(dividends);
      byYear.put(y, dividends);
      for (Integer q : byQuarter.get(y).keySet()) {
        dividends = byQuarter.get(y).get(q);
        dividends = consolidateDividendsBySecurityGroup(dividends);
        byQuarter.get(y).put(q, dividends);
      }
      for (Integer m : byMonth.get(y).keySet()) {
        dividends = byMonth.get(y).get(m);
        dividends = consolidateDividendsBySecurityGroup(dividends);
        byMonth.get(y).put(m, dividends);
      }
    }
  }

  private Dividend getDividend(Transaction transaction, Map<Long, SecurityGroup> securityGroups) {
    Dividend dividend = new Dividend();
    dividend.getSecurityIds().add(transaction.getSecurityId());
    dividend.setAbsoluteValueGross(transaction.getGrossValue());
    dividend.setAbsoluteValueNet(transaction.getNetValue(mathContext));

    SecurityGroup securityGroup = securityGroups.get(transaction.getSecurityId());
    if (securityGroup != null) {
      dividend.setSecurityGroupId(securityGroup.getId());
    }
    return dividend;
  }

  private List<Dividend> consolidateDividendsByPosition(List<Dividend> dividends) {
    Map<Long, Sums> dividendsBySecurity = new HashMap<>();
    Map<Long, Sums> dividendsBySecurityGroup = new HashMap<>();
    long dividendId;
    Sums sums;
    for (Dividend dividend : dividends) {
      if (dividend.isGrouped()) {
        dividendId = dividend.getSecurityGroupId();
        if (!dividendsBySecurityGroup.containsKey(dividendId)) {
          dividendsBySecurityGroup.put(dividendId, new Sums());
        }
        sums = dividendsBySecurityGroup.get(dividendId);
      } else {
        dividendId = dividend.getSecurityIds().get(0);
        if (!dividendsBySecurity.containsKey(dividendId)) {
          dividendsBySecurity.put(dividendId, new Sums());
        }
        sums = dividendsBySecurity.get(dividendId);
      }

      sums.add(dividend);
    }

    List<Dividend> result = new ArrayList<>(dividendsBySecurity.size());
    BiConsumer<Long, Sums> consumer = (id, value) -> {
      Dividend dividend = new Dividend();
      dividend.setSecurityIds(value.getSecurityIds());
      dividend.setSecurityGroupId(value.getSecurityGroupId());
      dividend.setAbsoluteValueGross(value.getGrossSum());
      dividend.setAbsoluteValueNet(value.getNetSum());
      result.add(dividend);
    };
    dividendsBySecurity.forEach(consumer);
    dividendsBySecurityGroup.forEach(consumer);
    return result;
  }

  private DividendsByYearDto getDividendsByYear(int year, List<Dividend> dividends) {
    List<Dividend> consolidatedDividends = consolidateDividendsByPosition(dividends);
    DividendsByYearDto byYear = new DividendsByYearDto();
    Sums sums = getSums(consolidatedDividends);

    List<DividendDto> dividendDtos = new ArrayList<>(consolidatedDividends.size());

    for (Dividend dividend : consolidatedDividends) {
      dividend.setRelativeValueGross(ratioOf(dividend.getAbsoluteValueGross(), sums.getGrossSum(), mathContext));
      dividend.setRelativeValueNet(ratioOf(dividend.getAbsoluteValueNet(), sums.getNetSum(), mathContext));
      dividendDtos.add(dividendMapper.toDto(dividend));
    }

    byYear.setYear(year);
    byYear.setSumGross(sums.getGrossSum());
    byYear.setSumNet(sums.getNetSum());
    byYear.setDividends(dividendDtos);
    return byYear;
  }

  private DividendsByQuarterDto getDividendsByQuarter(int year, int quarter, List<Dividend> dividends) {
    DividendsByYearDto byYear = getDividendsByYear(year, dividends);
    DividendsByQuarterDto byQuarter = new DividendsByQuarterDto();
    byQuarter.setYear(year);
    byQuarter.setQuarter(quarter);
    byQuarter.setSumGross(byYear.getSumGross());
    byQuarter.setSumNet(byYear.getSumNet());
    byQuarter.setDividends(byYear.getDividends());
    return byQuarter;
  }

  private DividendsByMonthDto getDividendsByMonth(int year, int month, List<Dividend> dividends) {
    DividendsByYearDto byYear = getDividendsByYear(year, dividends);
    DividendsByMonthDto byMonth = new DividendsByMonthDto();
    byMonth.setYear(year);
    byMonth.setMonth(month);
    byMonth.setSumGross(byYear.getSumGross());
    byMonth.setSumNet(byYear.getSumNet());
    byMonth.setDividends(byYear.getDividends());
    return byMonth;
  }

  private List<DividendYieldDto> calculateDividendYields(Set<Long> portfolioIds,
                                                         Map<Long, List<Transaction>> dividendsBySecurityId) {
    Map<Long, SecurityGroup> securityGroups = securityGroupService.getSecurityGroupsBySecurityId();
    Map<PositionKey, DividendYieldDto> dividendYields = new HashMap<>(dividendsBySecurityId.size());
    Map<PositionKey, PortfolioPosition> portfolioPositions = new HashMap<>();
    LocalDate today = LocalDate.now(clock);
    DividendYieldDto dividendYield;
    List<Transaction> regularDividends;
    Integer regularPaymentsPerYear;
    long securityId;
    PositionKey positionKey;

    for (PortfolioPosition portfolioPosition : portfolioPositionService.getPortfolioPositions(portfolioIds, true).getPositions()) {
      portfolioPositions.put(portfolioPosition.getPositionKey(), portfolioPosition);
    }

    for (Map.Entry<Long, List<Transaction>> entry : dividendsBySecurityId.entrySet()) {
      securityId = entry.getKey();
      positionKey = PositionKey.ofSecurity(securityId);

      // If the respective portfolio position was consolidated by security group, also consolidate the dividend payment.
      if (securityGroups.containsKey(securityId) && !portfolioPositions.containsKey(positionKey)) {
        positionKey = PositionKey.ofSecurityGroup(securityGroups.get(securityId).getId());
      }

      if (!portfolioPositions.containsKey(positionKey)) {
        continue;
      }

      dividendYield = dividendYields.get(positionKey);
      if (dividendYield == null) {
        dividendYield = new DividendYieldDto();
        dividendYield.setSecurityIds(new LinkedList<>());
        dividendYield.setSecurityGroupId(portfolioPositions.get(positionKey).getSecurityGroupId());
        dividendYield.setTtmIncomeGross(ZERO);
        dividendYield.setTtmIncomeNet(ZERO);
        dividendYields.put(positionKey, dividendYield);
      }
      dividendYield.getSecurityIds().add(securityId);
      addTrailingTwelveMonthsIncome(dividendYield, entry.getValue(), today);

      regularDividends = getRegularDividends(portfolioIds, entry.getValue());
      regularPaymentsPerYear = getRegularPaymentsPerYear(securityId, regularDividends);
      if (regularPaymentsPerYear != null) {
        addEstimatedPayment(dividendYield, regularPaymentsPerYear, regularDividends.getLast());
      }
    }

    for (Map.Entry<PositionKey, DividendYieldDto> entry : dividendYields.entrySet()) {
      setYields(entry.getValue(), portfolioPositions.get(entry.getKey()));
    }

    List<DividendYieldDto> result = new ArrayList<>(dividendYields.values());
    result.sort(DIVIDEND_YIELD_ORDER);
    return result;
  }

  private void addTrailingTwelveMonthsIncome(DividendYieldDto dividendYield, List<Transaction> dividends, LocalDate today) {
    for (Transaction dividend : dividends) {
      if (dividend.getDate().isAfter(today.minusYears(1)) && !dividend.getDate().isAfter(today)) {
        dividendYield.setTtmIncomeGross(dividendYield.getTtmIncomeGross().add(dividend.getGrossValue(), mathContext));
        dividendYield.setTtmIncomeNet(dividendYield.getTtmIncomeNet().add(dividend.getNetValue(mathContext), mathContext));
      }
    }
  }

  /**
   * Determines the number of regular payments per year from the intervals between the three latest regular payments. Checked in this
   * order, with the interval being the days from the second-latest to the latest payment:
   * <ul>
   *   <li>the two intervals differ by more than 15 days, or the interval is 165 to 195 days: semi-annually</li>
   *   <li>at most 35 days: monthly</li>
   *   <li>80 to 100 days: quarterly</li>
   *   <li>350 to 380 days: yearly</li>
   * </ul>
   * With fewer than three regular payments, semi-annual payments cannot be told apart from the others.
   *
   * @param securityId identifies the security the payments belong to
   * @param regularDividends the security's regular dividend payments, ordered by date ascending
   * @return the number of regular payments per year, or {@code null} if no payment rhythm can be determined
   */
  private Integer getRegularPaymentsPerYear(long securityId, List<Transaction> regularDividends) {
    if (regularDividends.size() < 3) {
      return null;
    }

    Transaction latestPayment = regularDividends.getLast();
    Transaction secondLatestPayment = regularDividends.get(regularDividends.size() - 2);
    Transaction thirdLatestPayment = regularDividends.get(regularDividends.size() - 3);

    long intervalLatestToSecond = DAYS.between(secondLatestPayment.getDate(), latestPayment.getDate());
    long intervalSecondToThird = DAYS.between(thirdLatestPayment.getDate(), secondLatestPayment.getDate());

    if (Math.abs(intervalLatestToSecond - intervalSecondToThird) > 15
        || (intervalLatestToSecond >= 165) && (intervalLatestToSecond <= 195)) {
      return 2;
    } else if (intervalLatestToSecond <= 35) {
      return 12;
    } else if (intervalLatestToSecond >= 80 && intervalLatestToSecond <= 100) {
      return 4;
    } else if (intervalLatestToSecond >= 350 && intervalLatestToSecond <= 380) {
      return 1;
    }

    log.warn("Could not estimate regular dividend payments for securityId {} - latest regular pay dates: {}, {}, {}", securityId,
        latestPayment.getDate(), secondLatestPayment.getDate(), thirdLatestPayment.getDate());
    return null;
  }

  private void addEstimatedPayment(DividendYieldDto dividendYield, int regularPaymentsPerYear, Transaction latestPayment) {
    if (dividendYield.getRegularDividendPaymentsPerYear() == null) {
      dividendYield.setRegularDividendPaymentsPerYear(regularPaymentsPerYear);
    }

    BigDecimal paymentsPerYear = BigDecimal.valueOf(regularPaymentsPerYear);
    BigDecimal estimatedGross = Objects.requireNonNullElse(dividendYield.getEstimatedPaymentGross(), ZERO);
    BigDecimal estimatedNet = Objects.requireNonNullElse(dividendYield.getEstimatedPaymentNet(), ZERO);
    dividendYield.setEstimatedPaymentGross(estimatedGross.add(
        paymentsPerYear.multiply(latestPayment.getGrossValue(), mathContext), mathContext));
    dividendYield.setEstimatedPaymentNet(estimatedNet.add(
        paymentsPerYear.multiply(latestPayment.getNetValue(mathContext), mathContext), mathContext));
  }

  private void setYields(DividendYieldDto dividendYield, PortfolioPosition portfolioPosition) {
    BigDecimal currentSize = portfolioPosition.getCurrentSizeAbsolute();
    BigDecimal purchaseValue = portfolioPosition.getPurchaseValueAbsolute();

    if (dividendYield.getRegularDividendPaymentsPerYear() != null) {
      dividendYield.setCurrentYieldGross(ratioOf(dividendYield.getEstimatedPaymentGross(), currentSize, mathContext));
      dividendYield.setCurrentYieldNet(ratioOf(dividendYield.getEstimatedPaymentNet(), currentSize, mathContext));
      dividendYield.setYieldOnCostGross(ratioOf(dividendYield.getEstimatedPaymentGross(), purchaseValue, mathContext));
      dividendYield.setYieldOnCostNet(ratioOf(dividendYield.getEstimatedPaymentNet(), purchaseValue, mathContext));
    }

    dividendYield.setTtmCurrentYieldGross(ratioOf(dividendYield.getTtmIncomeGross(), currentSize, mathContext));
    dividendYield.setTtmCurrentYieldNet(ratioOf(dividendYield.getTtmIncomeNet(), currentSize, mathContext));
    dividendYield.setTtmYieldOnCostGross(ratioOf(dividendYield.getTtmIncomeGross(), purchaseValue, mathContext));
    dividendYield.setTtmYieldOnCostNet(ratioOf(dividendYield.getTtmIncomeNet(), purchaseValue, mathContext));
  }

  private List<Transaction> getRegularDividends(Set<Long> portfolioIds, List<Transaction> transactions) {
    List<Transaction> regularDividends = transactions.stream().filter(e -> e.getTransactionType().equals(
        TransactionTypeDto.DIVIDEND)).toList();
    if (portfolioIds.size() == 1) {
      return regularDividends;
    }

    List<Transaction> consolidated = new ArrayList<>(transactions.size());
    final double maxDifferenceInDays = 7;
    boolean consolidateWithPrevious;
    Transaction previous = null;

    for (Transaction transaction : regularDividends) {
      consolidateWithPrevious = previous != null && DAYS.between(previous.getDate(),
          transaction.getDate()) <= maxDifferenceInDays;
      if (consolidateWithPrevious) {
        consolidateTransaction(previous, transaction);
      } else {
        // Consolidation adds into previous, so it works on a copy to leave the given transactions unchanged.
        previous = copyOfPayment(transaction);
        consolidated.add(previous);
      }
    }

    return consolidated;
  }

  /**
   * Copies the fields a payment's gross and net value are computed from.
   *
   * @param transaction the payment to copy
   * @return a new transaction with the date, transaction type, gross value, tax and fee of {@code transaction}
   */
  private Transaction copyOfPayment(Transaction transaction) {
    Transaction copy = new Transaction();
    copy.setDate(transaction.getDate());
    copy.setTransactionType(transaction.getTransactionType());
    copy.setGrossValue(transaction.getGrossValue());
    copy.setTax(transaction.getTax());
    copy.setFee(transaction.getFee());
    return copy;
  }

  private void consolidateTransaction(Transaction base, Transaction summand) {
    base.setGrossValue(base.getGrossValue().add(summand.getGrossValue(), mathContext));
    BigDecimal baseValue = base.getTax() == null ? ZERO : base.getTax();
    BigDecimal summandValue = summand.getTax() == null ? ZERO : summand.getTax();
    base.setTax(baseValue.add(summandValue, mathContext));

    baseValue = base.getFee() == null ? ZERO : base.getFee();
    summandValue = summand.getFee() == null ? ZERO : summand.getFee();
    base.setFee(baseValue.add(summandValue, mathContext));
  }

  private List<Dividend> consolidateDividendsBySecurityGroup(List<Dividend> dividends) {
    Map<Long, Dividend> consolidatedDividends = new HashMap<>();
    List<Dividend> result = new ArrayList<>(dividends.size());
    Dividend consolidatedDividend;
    Long securityGroupId;

    for (Dividend dividend : dividends) {
      securityGroupId = dividend.getSecurityGroupId();
      if (securityGroupId == null) {
        result.add(dividend);
        continue;
      }

      consolidatedDividend = consolidatedDividends.get(securityGroupId);
      if (consolidatedDividend == null) {
        result.add(dividend);
        consolidatedDividends.put(securityGroupId, dividend);
      } else {
        consolidateDividend(consolidatedDividend, dividend);
      }
    }
    return result;
  }

  private void consolidateDividend(Dividend base, Dividend summand) {
    List<Long> baseSecurityIds = base.getSecurityIds();
    List<Long> summandSecurityIds = summand.getSecurityIds();
    for (Long securityId : summandSecurityIds) {
      if (!baseSecurityIds.contains(securityId)) {
        baseSecurityIds.add(securityId);
      }
    }

    base.setAbsoluteValueGross(base.getAbsoluteValueGross().add(summand.getAbsoluteValueGross(), mathContext));
    base.setAbsoluteValueNet(base.getAbsoluteValueNet().add(summand.getAbsoluteValueNet(), mathContext));
  }

  private void setDisplayNames(DividendsDto dividends) {
    Map<Long, String> securityNames = securityService.getNamesById();
    Map<Long, SecurityGroup> securityGroups = securityGroupService.getSecurityGroupsBySecurityId();
    Consumer<DividendDto> setDisplayNames = dividend -> {
      List<Long> securityIds = dividend.getSecurityIds();
      if (securityIds.size() == 1) {
        dividend.setDisplayName(securityNames.get(securityIds.get(0)));
      } else {
        dividend.setDisplayName(securityGroups.get(securityIds.get(0)).getName());
      }
    };

    dividends.getByYear().forEach(byYear -> byYear.getDividends().forEach(setDisplayNames));
    dividends.getByQuarter().forEach(byQuarter -> byQuarter.getDividends().forEach(setDisplayNames));
    dividends.getByMonth().forEach(byMonth -> byMonth.getDividends().forEach(setDisplayNames));
    dividends.getDividendYield().forEach(dividendYield -> {
      List<Long> securityIds = dividendYield.getSecurityIds();
      if (securityIds.size() == 1) {
        dividendYield.setDisplayName(securityNames.get(securityIds.get(0)));
      } else {
        SecurityGroup securityGroup;
        int i = 0;
        do {
          securityGroup = securityGroups.get(securityIds.get(i));
          i++;
        } while (securityGroup == null && i < securityIds.size());

        if (securityGroup == null) {
          dividendYield.setDisplayName("");
        } else {
          dividendYield.setDisplayName(securityGroup.getName());
        }
      }
    });
  }

  private void validatePortfolioIds(Set<Long> portfolioIds) throws BadRequestException, NotFoundException {
    if (portfolioIds.isEmpty()) {
      throw new BadRequestException();
    }
    if (!portfolioService.portfoliosHaveSameCurrency(portfolioIds)) {
      throw new BadRequestException();
    }
  }

  private Sums getSums(List<Dividend> dividends) {
    Sums sums = new Sums();

    for (Dividend dividend : dividends) {
      sums.add(dividend);
    }

    return sums;
  }

  @Data
  private class Sums {

    private BigDecimal grossSum = ZERO;
    private BigDecimal netSum = ZERO;
    private List<Long> securityIds = new LinkedList<>();
    private Long securityGroupId = null;

    void add(Dividend dividend) {
      securityGroupId = dividend.getSecurityGroupId();
      grossSum = grossSum.add(dividend.getAbsoluteValueGross(), mathContext);
      netSum = netSum.add(dividend.getAbsoluteValueNet(), mathContext);

      for (Long securityId : dividend.getSecurityIds()) {
        if (!securityIds.contains(securityId)) {
          securityIds.add(securityId);
        }
      }
    }
  }
}
