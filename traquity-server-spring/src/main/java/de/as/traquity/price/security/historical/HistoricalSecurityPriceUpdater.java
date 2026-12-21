package de.as.traquity.price.security.historical;

import de.as.traquity.exchangerates.ExchangeRateReadyEvent;
import java.util.Collection;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "historical-security-price.update.enabled", havingValue = "true")
class HistoricalSecurityPriceUpdater {

  private final HistoricalSecurityPriceServiceImpl historicalSecurityPriceService;
  private final TradePriceDeriver tradePriceDeriver;

  @EventListener(ExchangeRateReadyEvent.class)
  void updateHistoricalPrices() {
    log.info("Start updating historical prices");
    Collection<Long> securityIds = historicalSecurityPriceService.getActiveConfigSecurityIds();
    for (long securityId : securityIds) {
      historicalSecurityPriceService.tryUpdatePrices(securityId);
    }

    tradePriceDeriver.deriveMissingTradePrices();
    log.info("Updating historical prices done");
  }
}
