package de.as.traquity.common.authorization;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpHeaders;

@TestConfiguration
public class AuthorizedMockMvcConfig {

  @Bean
  MockMvcBuilderCustomizer tokenCustomizer(TraquityToken traquityToken) {
    return builder -> builder.defaultRequest(get("/").header(HttpHeaders.AUTHORIZATION, "Bearer " + traquityToken.toText()));
  }
}
