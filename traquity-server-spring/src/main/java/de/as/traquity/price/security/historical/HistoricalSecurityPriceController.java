package de.as.traquity.price.security.historical;

import de.as.traquity.common.authorization.CanReadHistoricalSecurityPrices;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.price.security.historical.api.controller.HistoricalSecurityPriceApiDelegate;
import de.as.traquity.price.security.historical.api.model.HistoricalSecurityPriceDto;
import de.as.traquity.security.SecurityService;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class HistoricalSecurityPriceController implements HistoricalSecurityPriceApiDelegate {

  private final HistoricalSecurityPriceService historicalSecurityPriceService;
  private final HistoricalSecurityPriceMapper historicalSecurityPriceMapper;
  private final SecurityService securityService;

  @Override
  @CanReadHistoricalSecurityPrices
  public ResponseEntity<List<HistoricalSecurityPriceDto>> getHistoricalSecurityPrices(Long securityId,
                                                                                      LocalDate startDate,
                                                                                      String currency) {
    if (!securityService.securityExists(securityId)) {
      throw new NotFoundException();
    }
    DailySecurityPrices dailyPrices = currency == null
        ? historicalSecurityPriceService.getDailyPrices(securityId, startDate)
        : historicalSecurityPriceService.getDailyPrices(securityId, startDate, currency);
    List<HistoricalSecurityPriceDto> responseBody = dailyPrices.prices().entrySet().stream()
        .map(price -> historicalSecurityPriceMapper.toDto(securityId, price.getKey(), price.getValue(), dailyPrices.currency()))
        .toList();
    return ResponseEntity.ok(responseBody);
  }
}
