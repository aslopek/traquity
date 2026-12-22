package de.as.traquity.portfolio.returns.income;

import de.as.traquity.portfolio.returns.api.controller.PortfolioReturnsIncomeApiDelegate;
import de.as.traquity.portfolio.returns.api.model.IncomeTypeDto;
import de.as.traquity.portfolio.returns.api.model.PerformanceDto;
import de.as.traquity.portfolio.returns.mapper.PerformanceMapper;
import de.as.traquity.portfolio.returns.model.Performance;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class IncomeController implements PortfolioReturnsIncomeApiDelegate {

  private final IncomeService incomeService;
  private final PerformanceMapper incomeMapper;

  @Override
  public ResponseEntity<List<PerformanceDto>> getIncome(List<Long> portfolioIds, List<Long> securityIds,
                                                        List<IncomeTypeDto> incomeTypes) {
    List<Performance> income =
        incomeService.getIncome(Set.copyOf(portfolioIds), Set.copyOf(securityIds), Set.copyOf(incomeTypes));
    List<PerformanceDto> responseBody = income.stream().map(incomeMapper::toPerformanceDto).toList();
    return ResponseEntity.ok(responseBody);
  }
}
