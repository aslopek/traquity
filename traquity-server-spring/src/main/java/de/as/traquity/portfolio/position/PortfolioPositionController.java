package de.as.traquity.portfolio.position;

import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.portfolio.PortfolioService;
import de.as.traquity.portfolio.position.api.controller.PortfolioPositionApiDelegate;
import de.as.traquity.portfolio.position.api.model.LotDto;
import de.as.traquity.portfolio.position.api.model.PortfolioCompositionDto;
import de.as.traquity.security.SecurityService;
import java.util.HashSet;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class PortfolioPositionController implements PortfolioPositionApiDelegate {

  private final PortfolioService portfolioService;
  private final SecurityService securityService;
  private final PortfolioPositionService portfolioPositionService;
  private final PortfolioPositionMapper portfolioPositionMapper;
  private final LotMapper lotMapper;

  @Override
  public ResponseEntity<PortfolioCompositionDto> getPortfolioPositions(List<Long> portfolios) {
    PortfolioComposition positions;

    if (portfolios.size() == 1) {
      positions = portfolioPositionService.getPortfolioPositions(portfolios.getFirst(), true);
    } else {
      positions = portfolioPositionService.getPortfolioPositions(new HashSet<>(portfolios), true);
    }

    PortfolioCompositionDto responseBody = portfolioPositionMapper.toPortfolioCompositionDto(positions);
    return ResponseEntity.ok(responseBody);
  }

  @Override
  public ResponseEntity<List<LotDto>> getLots(Long portfolioId, Long securityId) {
    if (!portfolioService.portfolioExists(portfolioId) || !securityService.securityExists(securityId)) {
      throw new NotFoundException();
    }
    List<LotDto> responseBody = portfolioPositionService.getLots(portfolioId, securityId).stream().map(lotMapper::toDto).toList();
    return ResponseEntity.ok(responseBody);
  }
}
