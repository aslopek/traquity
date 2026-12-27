package de.as.traquity.portfolio;

import de.as.traquity.common.authorization.CanReadPortfolios;
import de.as.traquity.common.authorization.CanWritePortfolios;
import de.as.traquity.portfolio.api.controller.PortfolioApiDelegate;
import de.as.traquity.portfolio.api.model.PortfolioCreateDto;
import de.as.traquity.portfolio.api.model.PortfolioReadDto;
import de.as.traquity.portfolio.api.model.PortfolioUpdateDto;
import java.net.URI;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class PortfolioController implements PortfolioApiDelegate {

  private static final String PORTFOLIO_URI_PATTERN = "/portfolios/%d";

  private final PortfolioService portfolioService;
  private final PortfolioMapper portfolioMapper;

  @Override
  @CanWritePortfolios
  public ResponseEntity<PortfolioReadDto> createPortfolio(PortfolioCreateDto portfolioCreateDto) {
    Portfolio portfolio = portfolioService.createPortfolio(portfolioCreateDto.getName(), portfolioCreateDto.getCurrency());
    PortfolioReadDto responseBody = portfolioMapper.toDto(portfolio);
    URI locationHeader = URI.create(String.format(PORTFOLIO_URI_PATTERN, portfolio.getId()));
    return ResponseEntity.created(locationHeader).body(responseBody);
  }

  @Override
  @CanReadPortfolios
  public ResponseEntity<List<PortfolioReadDto>> getPortfolios() {
    List<Portfolio> portfolios = portfolioService.getPortfolios();
    List<PortfolioReadDto> responseBody = portfolios.stream().map(portfolioMapper::toDto).toList();
    for (PortfolioReadDto portfolio : responseBody) {
      addLogoLink(portfolio);
    }
    return ResponseEntity.ok(responseBody);
  }

  @Override
  @CanReadPortfolios
  public ResponseEntity<PortfolioReadDto> getPortfolio(Long id) {
    Portfolio portfolio = portfolioService.getPortfolio(id);
    PortfolioReadDto responseBody = portfolioMapper.toDto(portfolio);
    if (portfolioService.hasLogo(id)) {
      responseBody.getLinks().setLogo(String.format(PORTFOLIO_URI_PATTERN, id) + "/logo");
    }
    return ResponseEntity.ok(responseBody);
  }

  @Override
  @CanWritePortfolios
  public ResponseEntity<PortfolioReadDto> updatePortfolio(Long id, PortfolioUpdateDto portfolioUpdateDto) {
    Portfolio portfolio = portfolioService.updatePortfolio(id, portfolioUpdateDto.getName(), portfolioUpdateDto.getCurrency(),
        portfolioUpdateDto.getVersion());
    PortfolioReadDto responseBody = portfolioMapper.toDto(portfolio);
    addLogoLink(responseBody);
    return ResponseEntity.ok(responseBody);
  }

  @Override
  @CanWritePortfolios
  public ResponseEntity<Void> deletePortfolio(Long id) {
    portfolioService.deletePortfolio(id);
    return ResponseEntity.noContent().build();
  }

  private void addLogoLink(PortfolioReadDto portfolio) {
    if (portfolioService.hasLogo(portfolio.getId())) {
      portfolio.getLinks().setLogo(String.format(PORTFOLIO_URI_PATTERN, portfolio.getId()) + "/logo");
    }
  }
}
