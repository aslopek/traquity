package de.as.traquity.portfolio.returns.income;

import de.as.traquity.common.authorization.CanReadReturns;
import de.as.traquity.portfolio.returns.api.controller.PortfolioReturnsIncomeApiDelegate;
import de.as.traquity.portfolio.returns.api.model.IncomeDto;
import de.as.traquity.portfolio.returns.api.model.IncomeTypeDto;
import de.as.traquity.portfolio.returns.mapper.IncomeMapper;
import de.as.traquity.portfolio.returns.model.Income;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class IncomeController implements PortfolioReturnsIncomeApiDelegate {

  private final IncomeService incomeService;
  private final IncomeMapper incomeMapper;

  @Override
  @CanReadReturns
  public ResponseEntity<List<IncomeDto>> getIncome(List<Long> portfolioIds, List<Long> securityIds, List<IncomeTypeDto> incomeTypes) {
    List<Income> incomes = incomeService.getIncome(Set.copyOf(portfolioIds), Set.copyOf(securityIds), Set.copyOf(incomeTypes));
    List<IncomeDto> responseBody = incomes.stream().map(incomeMapper::toIncomeDto).toList();
    return ResponseEntity.ok(responseBody);
  }
}
