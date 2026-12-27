package de.as.traquity.price.security.historical;

import static java.lang.Boolean.TRUE;

import de.as.traquity.common.authorization.CanReadHistoricalSecurityPrices;
import de.as.traquity.common.authorization.CanWriteHistoricalSecurityPrices;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.price.security.historical.api.controller.HistoricalSecurityPriceConfigApiDelegate;
import de.as.traquity.price.security.historical.api.model.HistoricalSecurityPriceConfigCreateDto;
import de.as.traquity.price.security.historical.api.model.HistoricalSecurityPriceConfigReadDto;
import de.as.traquity.price.security.historical.api.model.HistoricalSecurityPriceConfigUpdateDto;
import de.as.traquity.security.SecurityService;
import java.net.URI;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class HistoricalSecurityPriceConfigController implements HistoricalSecurityPriceConfigApiDelegate {

  private static final String CONFIG_URI_PATTERN = "/securities/%d/historical-prices/config";

  private final HistoricalSecurityPriceService historicalSecurityPriceService;
  private final HistoricalSecurityPriceConfigMapper historicalSecurityPriceConfigMapper;
  private final SecurityService securityService;

  @Override
  @CanWriteHistoricalSecurityPrices
  public ResponseEntity<HistoricalSecurityPriceConfigReadDto> createHistoricalSecurityPriceConfig(
      Long securityId, HistoricalSecurityPriceConfigCreateDto historicalSecurityPriceConfigCreateDto) {
    if (!securityService.securityExists(securityId)) {
      throw new NotFoundException();
    }

    HistoricalSecurityPriceConfig config =
        historicalSecurityPriceConfigMapper.fromCreateDto(historicalSecurityPriceConfigCreateDto);
    config.setSecurityId(securityId);
    config = historicalSecurityPriceService.createConfig(config);

    HistoricalSecurityPriceConfigReadDto responseBody = historicalSecurityPriceConfigMapper.toDto(config);
    URI locationHeader = URI.create(String.format(CONFIG_URI_PATTERN, securityId));
    return ResponseEntity.created(locationHeader).body(responseBody);
  }

  @Override
  @CanReadHistoricalSecurityPrices
  public ResponseEntity<HistoricalSecurityPriceConfigReadDto> getHistoricalSecurityPriceConfig(Long securityId) {
    HistoricalSecurityPriceConfig config = historicalSecurityPriceService.getConfig(securityId);
    return ResponseEntity.ok(historicalSecurityPriceConfigMapper.toDto(config));
  }

  @Override
  @CanWriteHistoricalSecurityPrices
  public ResponseEntity<HistoricalSecurityPriceConfigReadDto> updateHistoricalSecurityPriceConfig(
      Long securityId, HistoricalSecurityPriceConfigUpdateDto historicalSecurityPriceConfigUpdateDto,
      Boolean removeExistingPrices) {
    HistoricalSecurityPriceConfig config =
        historicalSecurityPriceConfigMapper.fromUpdateDto(historicalSecurityPriceConfigUpdateDto);
    config.setSecurityId(securityId);
    config = historicalSecurityPriceService.updateConfig(config, TRUE.equals(removeExistingPrices));

    HistoricalSecurityPriceConfigReadDto responseBody = historicalSecurityPriceConfigMapper.toDto(config);
    return ResponseEntity.ok(responseBody);
  }
}
