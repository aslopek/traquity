package de.as.traquity.exchangerates;

import java.util.function.Supplier;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestTemplate;

@Configuration
@RequiredArgsConstructor
class ExchangeRateConfig {

  @Bean
  Supplier<EcbExchangeRateFetcher> ecbExchangeRateFetcherSupplier(final RestTemplate restTemplate) {
    return () -> new EcbExchangeRateFetcher(restTemplate);
  }
}
