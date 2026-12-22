package de.as.traquity.portfolio.returns.position;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import java.util.Set;

public interface PositionPerformanceService {

  /**
   * Calculates the performance of the given securities in the given portfolios over their whole transaction history.
   *
   * @param portfolioIds    the portfolios to cover; they must all share one currency
   * @param securityIds the securities to cover, {@code null} for every security with a transaction in one of the portfolios
   * @return performance metrics for the given securities in the given portfolios
   * @throws BadRequestException when {@code portfolioIds} is {@code null} or empty, {@code securityIds} is non-{@code null} but empty, or
   *                              the given portfolios don't all share one currency
   * @throws NotFoundException   when {@code portfolioIds} or {@code securityIds} identify a portfolio or security that doesn't exist
   */
  PositionPerformance getPositionPerformance(Set<Long> portfolioIds, Set<Long> securityIds)
      throws BadRequestException, NotFoundException;
}
