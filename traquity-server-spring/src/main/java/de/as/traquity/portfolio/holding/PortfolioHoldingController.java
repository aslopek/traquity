package de.as.traquity.portfolio.holding;

import de.as.traquity.common.authorization.CanReadHoldings;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.portfolio.PortfolioService;
import de.as.traquity.portfolio.holding.api.controller.PortfolioHoldingApiDelegate;
import de.as.traquity.portfolio.holding.api.model.LotDto;
import de.as.traquity.portfolio.holding.api.model.PortfolioCompositionDto;
import de.as.traquity.security.SecurityService;
import java.util.HashSet;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class PortfolioHoldingController implements PortfolioHoldingApiDelegate {

  private final PortfolioService portfolioService;
  private final SecurityService securityService;
  private final PortfolioHoldingService portfolioHoldingService;
  private final PortfolioHoldingMapper portfolioHoldingMapper;
  private final LotMapper lotMapper;

  @Override
  @CanReadHoldings
  public ResponseEntity<PortfolioCompositionDto> getPortfolioHoldings(List<Long> portfolios) {
    PortfolioComposition holdings;

    if (portfolios.size() == 1) {
      holdings = portfolioHoldingService.getPortfolioHoldings(portfolios.getFirst(), true);
    } else {
      holdings = portfolioHoldingService.getPortfolioHoldings(new HashSet<>(portfolios), true);
    }

    PortfolioCompositionDto responseBody = portfolioHoldingMapper.toPortfolioCompositionDto(holdings);
    return ResponseEntity.ok(responseBody);
  }

  @Override
  @CanReadHoldings
  public ResponseEntity<List<LotDto>> getLots(Long portfolioId, Long securityId) {
    if (!portfolioService.portfolioExists(portfolioId) || !securityService.securityExists(securityId)) {
      throw new NotFoundException();
    }
    List<LotDto> responseBody = portfolioHoldingService.getLots(portfolioId, securityId).stream().map(lotMapper::toDto).toList();
    return ResponseEntity.ok(responseBody);
  }
}
