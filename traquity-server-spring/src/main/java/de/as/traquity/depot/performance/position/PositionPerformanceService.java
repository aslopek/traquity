package de.as.traquity.depot.performance.position;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.NotFoundException;
import java.util.Set;

public interface PositionPerformanceService {

  /**
   * Calculates the performance of the given securities in the given depots over their whole transaction history.
   *
   * @param depotIds    the depots to cover; they must all share one currency
   * @param securityIds the securities to cover, {@code null} for every security with a transaction in one of the depots
   * @return performance metrics for the given securities in the given depots
   * @throws BadRequestException when {@code depotIds} is {@code null} or empty, {@code securityIds} is non-{@code null} but empty, or
   *                              the given depots don't all share one currency
   * @throws NotFoundException   when {@code depotIds} or {@code securityIds} identify a depot or security that doesn't exist
   */
  PositionPerformance getPositionPerformance(Set<Long> depotIds, Set<Long> securityIds)
      throws BadRequestException, NotFoundException;
}
