package de.as.traquity.portfolio.returns.position;

import de.as.traquity.portfolio.returns.api.controller.PortfolioReturnsPositionApiDelegate;
import de.as.traquity.portfolio.returns.api.model.PositionReturnsDto;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class PositionReturnsController implements PortfolioReturnsPositionApiDelegate {

  private final PositionReturnsService positionReturnsService;
  private final PositionReturnsMapper positionReturnsMapper;

  @Override
  public ResponseEntity<PositionReturnsDto> getPositionReturns(List<Long> portfolioIds, List<Long> securityIds) {
    PositionReturns returns = positionReturnsService.getPositionReturns(Set.copyOf(portfolioIds),
        securityIds == null ? null : Set.copyOf(securityIds));
    return ResponseEntity.ok(positionReturnsMapper.toDto(returns));
  }
}
