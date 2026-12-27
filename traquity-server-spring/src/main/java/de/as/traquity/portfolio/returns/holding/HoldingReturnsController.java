package de.as.traquity.portfolio.returns.holding;

import de.as.traquity.common.authorization.CanReadReturns;
import de.as.traquity.portfolio.returns.api.controller.PortfolioReturnsHoldingApiDelegate;
import de.as.traquity.portfolio.returns.api.model.HoldingReturnsDto;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class HoldingReturnsController implements PortfolioReturnsHoldingApiDelegate {

  private final HoldingReturnsService holdingReturnsService;
  private final HoldingReturnsMapper holdingReturnsMapper;

  @Override
  @CanReadReturns
  public ResponseEntity<HoldingReturnsDto> getHoldingReturns(List<Long> portfolioIds, List<Long> securityIds) {
    HoldingReturns returns = holdingReturnsService.getHoldingReturns(Set.copyOf(portfolioIds),
        securityIds == null ? null : Set.copyOf(securityIds));
    return ResponseEntity.ok(holdingReturnsMapper.toDto(returns));
  }
}
