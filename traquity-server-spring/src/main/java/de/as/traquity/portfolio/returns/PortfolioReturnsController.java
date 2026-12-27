package de.as.traquity.portfolio.returns;

import de.as.traquity.common.authorization.CanReadReturns;
import de.as.traquity.portfolio.returns.api.controller.PortfolioReturnsApiDelegate;
import de.as.traquity.portfolio.returns.api.model.PortfolioReturnsDto;
import jakarta.validation.constraints.Min;
import java.util.HashSet;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class PortfolioReturnsController implements PortfolioReturnsApiDelegate {

  private final PortfolioReturnsService portfolioReturnsService;
  private final PortfolioReturnsMapper portfolioReturnsMapper;

  @Override
  @CanReadReturns
  public ResponseEntity<PortfolioReturnsDto> getPortfolioReturns(List<@Min(1L) Long> portfolioIds) {
    PortfolioReturns portfolioReturns = portfolioReturnsService.getPortfolioReturns(new HashSet<>(portfolioIds));
    PortfolioReturnsDto responseBody = portfolioReturnsMapper.toPortfolioReturnsDto(portfolioReturns);
    return ResponseEntity.ok(responseBody);
  }
}
