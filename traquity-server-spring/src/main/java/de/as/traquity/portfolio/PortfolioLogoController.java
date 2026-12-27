package de.as.traquity.portfolio;

import de.as.traquity.common.authorization.CanReadPortfolios;
import de.as.traquity.common.authorization.CanWritePortfolios;
import de.as.traquity.portfolio.api.controller.PortfolioLogoApiDelegate;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class PortfolioLogoController implements PortfolioLogoApiDelegate {

  private final PortfolioService portfolioService;

  @Override
  @CanWritePortfolios
  public ResponseEntity<Void> deleteLogo(Long id) {
    portfolioService.deleteLogo(id);
    return ResponseEntity.noContent().build();
  }

  @Override
  @CanReadPortfolios
  public ResponseEntity<Resource> getLogo(Long id) {
    return ResponseEntity.ok(portfolioService.getLogo(id));
  }

  @Override
  @CanWritePortfolios
  public ResponseEntity<Void> setLogo(Long id, Resource body) {
    portfolioService.setLogo(id, body);
    return ResponseEntity.noContent().build();
  }
}
