package de.as.traquity.portfolio.dividend;

import de.as.traquity.common.authorization.CanReadDividends;
import de.as.traquity.portfolio.dividend.api.controller.DividendApiDelegate;
import de.as.traquity.portfolio.dividend.api.model.DividendsDto;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class DividendController implements DividendApiDelegate {

  private final DividendService dividendService;

  @Override
  @CanReadDividends
  public ResponseEntity<DividendsDto> getDividends(List<Long> portfolioIds, Boolean includeSpecialDividends) {
    DividendsDto dividends = dividendService.getDividends(Set.copyOf(portfolioIds),
        includeSpecialDividends != null && includeSpecialDividends);
    return ResponseEntity.ok(dividends);
  }
}
