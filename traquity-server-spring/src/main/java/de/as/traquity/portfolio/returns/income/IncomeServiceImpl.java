package de.as.traquity.portfolio.returns.income;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.configuration.securitygroup.SecurityGroup;
import de.as.traquity.configuration.securitygroup.SecurityGroupService;
import de.as.traquity.portfolio.PortfolioService;
import de.as.traquity.portfolio.returns.api.model.IncomeTypeDto;
import de.as.traquity.portfolio.returns.model.Performance;
import de.as.traquity.portfolio.transaction.Transaction;
import de.as.traquity.portfolio.transaction.TransactionService;
import de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto;
import java.math.BigDecimal;
import java.math.MathContext;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class IncomeServiceImpl implements IncomeService {

  private final MathContext mathContext;
  private final TransactionService transactionService;
  private final SecurityGroupService securityGroupService;
  private final PortfolioService portfolioService;

  @Override
  public List<Performance> getIncome(Set<Long> portfolioIds, Set<Long> securityIds, Set<IncomeTypeDto> incomeTypes)
      throws BadRequestException {
    if (portfolioIds == null || portfolioIds.isEmpty() || securityIds == null || securityIds.isEmpty() || incomeTypes == null
        || incomeTypes.isEmpty()) {
      throw new BadRequestException();
    }
    if (!portfolioService.portfoliosHaveSameCurrency(portfolioIds)) {
      throw new BadRequestException();
    }

    Set<TransactionTypeDto> transactionTypes = new HashSet<>();
    if (incomeTypes.contains(IncomeTypeDto.DIVIDEND)) {
      transactionTypes.add(TransactionTypeDto.DIVIDEND);
      transactionTypes.add(TransactionTypeDto.SPECIAL_DIVIDEND);
    }
    if (incomeTypes.contains(IncomeTypeDto.SELL)) {
      transactionTypes.add(TransactionTypeDto.SELL);
    }
    if (incomeTypes.contains(IncomeTypeDto.OTHER)) {
      transactionTypes.add(TransactionTypeDto.TAX);
    }

    List<Performance> income = new ArrayList<>(securityIds.size());
    Map<Long, SecurityGroup> securityGroups = securityGroupService.getSecurityGroupsBySecurityId();
    Map<Long, Performance> performanceBySecurityGroup = new HashMap<>(securityGroups.size());
    Performance performance;
    Performance bySecurityGroup;
    for (Long securityId : securityIds) {
      performance = getPerformanceBySecurity(portfolioIds, securityId, transactionTypes);

      if (securityGroups.containsKey(securityId)) {
        bySecurityGroup = performanceBySecurityGroup.get(securityGroups.get(securityId).getId());
        if (bySecurityGroup == null) {
          performanceBySecurityGroup.put(securityGroups.get(securityId).getId(), performance);
        } else {
          bySecurityGroup.add(performance, mathContext);
          bySecurityGroup.getSecurityIds().add(securityId);
        }
      } else {
        income.add(performance);
      }
    }

    income.addAll(performanceBySecurityGroup.values());
    Collections.sort(income);
    income = income.stream().filter(e -> e.getAbsoluteValueGross().compareTo(BigDecimal.ZERO) != 0
        && e.getAbsoluteValueNet().compareTo(BigDecimal.ZERO) != 0).toList();
    return income;
  }

  private Performance getPerformanceBySecurity(Set<Long> portfolioIds, Long securityId,
                                               Set<TransactionTypeDto> transactionTypes) {
    Performance performance = new Performance();
    performance.getSecurityIds().add(securityId);
    List<Transaction> transactions = transactionService.getTransactions(portfolioIds, Set.of(securityId), transactionTypes);
    performance.getTransactions().addAll(transactions);
    BigDecimal grossValue, netValue;

    for (Transaction transaction : transactions) {
      grossValue = transaction.getGrossValue();
      netValue = transaction.getNetValue(mathContext);
      if (TransactionTypeDto.TAX.equals(transaction.getTransactionType())) {
        grossValue = grossValue.negate();
        netValue = netValue.negate();
      }
      performance.setAbsoluteValueGross(performance.getAbsoluteValueGross().add(grossValue, mathContext));
      performance.setAbsoluteValueNet(performance.getAbsoluteValueNet().add(netValue, mathContext));
    }

    return performance;
  }
}
