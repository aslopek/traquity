package de.as.traquity.portfolio.holding;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import java.util.List;
import java.util.Set;

public interface PortfolioHoldingService {

  PortfolioComposition getPortfolioHoldings(Set<Long> portfolioIds, boolean consolidateSecurityGroups)
      throws BadRequestException;

  PortfolioComposition getPortfolioHoldings(Long portfolioId, boolean consolidateSecurityGroups) throws BadRequestException;

  List<Lot> getLots(long portfolioId, long securityId) throws NotFoundException;
}
