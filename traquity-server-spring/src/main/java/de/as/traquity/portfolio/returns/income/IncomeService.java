package de.as.traquity.portfolio.returns.income;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.portfolio.returns.api.model.IncomeTypeDto;
import de.as.traquity.portfolio.returns.model.Income;
import java.util.List;
import java.util.Set;

public interface IncomeService {

  List<Income> getIncome(Set<Long> portfolioIds, Set<Long> securityIds, Set<IncomeTypeDto> incomeTypes)
      throws BadRequestException, NotFoundException;
}
