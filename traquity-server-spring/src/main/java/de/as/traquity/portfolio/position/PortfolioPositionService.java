package de.as.traquity.portfolio.position;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import java.util.List;
import java.util.Set;

public interface PortfolioPositionService {

  PortfolioComposition getPortfolioPositions(Set<Long> portfolioIds, boolean consolidateSecurityGroups)
      throws BadRequestException;

  PortfolioComposition getPortfolioPositions(Long portfolioId, boolean consolidateSecurityGroups) throws BadRequestException;

  List<Lot> getLots(long portfolioId, long securityId) throws NotFoundException;
}
