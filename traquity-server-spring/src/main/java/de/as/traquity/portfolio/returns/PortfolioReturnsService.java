package de.as.traquity.portfolio.returns;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import java.util.Set;

public interface PortfolioReturnsService {

  PortfolioReturns getPortfolioReturns(Set<Long> portfolioIds) throws BadRequestException, NotFoundException;
}
