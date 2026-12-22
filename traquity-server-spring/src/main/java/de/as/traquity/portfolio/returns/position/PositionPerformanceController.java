package de.as.traquity.portfolio.returns.position;

import de.as.traquity.portfolio.returns.api.controller.PortfolioReturnsPositionApiDelegate;
import de.as.traquity.portfolio.returns.api.model.PositionPerformanceDto;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class PositionPerformanceController implements PortfolioReturnsPositionApiDelegate {

  private final PositionPerformanceService positionPerformanceService;
  private final PositionPerformanceMapper positionPerformanceMapper;

  @Override
  public ResponseEntity<PositionPerformanceDto> getPositionPerformance(List<Long> portfolioIds, List<Long> securityIds) {
    PositionPerformance performance = positionPerformanceService.getPositionPerformance(Set.copyOf(portfolioIds),
        securityIds == null ? null : Set.copyOf(securityIds));
    return ResponseEntity.ok(positionPerformanceMapper.toDto(performance));
  }
}
