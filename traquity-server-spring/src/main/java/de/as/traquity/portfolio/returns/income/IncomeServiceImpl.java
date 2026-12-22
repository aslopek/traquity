package de.as.traquity.portfolio.returns.income;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.configuration.securitygroup.SecurityGroup;
import de.as.traquity.configuration.securitygroup.SecurityGroupService;
import de.as.traquity.portfolio.PortfolioService;
import de.as.traquity.portfolio.returns.api.model.IncomeTypeDto;
import de.as.traquity.portfolio.returns.model.Income;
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
  public List<Income> getIncome(Set<Long> portfolioIds, Set<Long> securityIds, Set<IncomeTypeDto> incomeTypes)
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

    List<Income> incomes = new ArrayList<>(securityIds.size());
    Map<Long, SecurityGroup> securityGroups = securityGroupService.getSecurityGroupsBySecurityId();
    Map<Long, Income> incomeBySecurityGroup = new HashMap<>(securityGroups.size());
    Income income;
    Income bySecurityGroup;
    for (Long securityId : securityIds) {
      income = getIncomeBySecurity(portfolioIds, securityId, transactionTypes);

      if (securityGroups.containsKey(securityId)) {
        bySecurityGroup = incomeBySecurityGroup.get(securityGroups.get(securityId).getId());
        if (bySecurityGroup == null) {
          incomeBySecurityGroup.put(securityGroups.get(securityId).getId(), income);
        } else {
          bySecurityGroup.add(income, mathContext);
          bySecurityGroup.getSecurityIds().add(securityId);
        }
      } else {
        incomes.add(income);
      }
    }

    incomes.addAll(incomeBySecurityGroup.values());
    Collections.sort(incomes);
    incomes = incomes.stream().filter(e -> e.getValueAbsoluteGross().compareTo(BigDecimal.ZERO) != 0
        && e.getValueAbsoluteNet().compareTo(BigDecimal.ZERO) != 0).toList();
    return incomes;
  }

  private Income getIncomeBySecurity(Set<Long> portfolioIds, Long securityId, Set<TransactionTypeDto> transactionTypes) {
    Income income = new Income();
    income.getSecurityIds().add(securityId);
    List<Transaction> transactions = transactionService.getTransactions(portfolioIds, Set.of(securityId), transactionTypes);
    income.getTransactions().addAll(transactions);
    BigDecimal grossValue, netValue;

    for (Transaction transaction : transactions) {
      grossValue = transaction.getGrossValue();
      netValue = transaction.getNetValue(mathContext);
      if (TransactionTypeDto.TAX.equals(transaction.getTransactionType())) {
        grossValue = grossValue.negate();
        netValue = netValue.negate();
      }
      income.setValueAbsoluteGross(income.getValueAbsoluteGross().add(grossValue, mathContext));
      income.setValueAbsoluteNet(income.getValueAbsoluteNet().add(netValue, mathContext));
    }

    return income;
  }
}
