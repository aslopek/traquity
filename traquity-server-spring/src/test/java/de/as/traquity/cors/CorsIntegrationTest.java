package de.as.traquity.cors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;
import static org.springframework.http.HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN;
import static org.springframework.http.HttpHeaders.ORIGIN;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import de.as.traquity.common.authorization.AuthorizedMockMvcConfig;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.FieldSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@DirtiesContext
@Sql("/truncate.sql")
@AutoConfigureMockMvc
@Import(AuthorizedMockMvcConfig.class)
class CorsIntegrationTest {

  private static final List<String> ALLOWED_ORIGINS = List.of("http://localhost:1234", "https://localhost:1235");
  private static final String OTHER_ORIGIN = "http://localhost:1236";

  private static final Endpoint[] ENDPOINTS = {
      new Endpoint(GET, "/admin/database"),
      new Endpoint(GET, "/admin/dev-mode"),
      new Endpoint(PUT, "/admin/dev-mode"),
      new Endpoint(GET, "/admin/pid"),
      new Endpoint(GET, "/admin/third-party-licenses"),

      new Endpoint(GET, "/config/clients/1"),
      new Endpoint(DELETE, "/config/clients/1"),
      new Endpoint(GET, "/config/clients/1/1"),
      new Endpoint(PUT, "/config/clients/1/1"),
      new Endpoint(DELETE, "/config/clients/1/1"),
      new Endpoint(GET, "/config/currencies"),
      new Endpoint(GET, "/config/currencies/default"),
      new Endpoint(GET, "/config/security-groups"),
      new Endpoint(POST, "/config/security-groups"),
      new Endpoint(PUT, "/config/security-groups/1"),
      new Endpoint(DELETE, "/config/security-groups/1"),

      new Endpoint(GET, "/historical-prices/data-sources"),
      new Endpoint(POST, "/historical-prices/data-sources"),
      new Endpoint(PUT, "/historical-prices/data-sources/1"),
      new Endpoint(DELETE, "/historical-prices/data-sources/1"),

      new Endpoint(GET, "/notifications/dividend-announcements"),
      new Endpoint(PUT, "/notifications/dividend-announcements/1"),
      new Endpoint(GET, "/notifications/dividend-announcements/configs"),
      new Endpoint(GET, "/notifications/dividend-announcements/configs/1"),
      new Endpoint(POST, "/notifications/dividend-announcements/configs/1"),
      new Endpoint(PUT, "/notifications/dividend-announcements/configs/1"),
      new Endpoint(DELETE, "/notifications/dividend-announcements/configs/1"),
      new Endpoint(GET, "/notifications/dividend-announcements/data-sources"),
      new Endpoint(POST, "/notifications/dividend-announcements/data-sources"),
      new Endpoint(PUT, "/notifications/dividend-announcements/data-sources/1"),
      new Endpoint(DELETE, "/notifications/dividend-announcements/data-sources/1"),

      new Endpoint(GET, "/portfolio-dividends"),
      new Endpoint(GET, "/portfolio-holdings"),
      new Endpoint(GET, "/portfolio-returns"),
      new Endpoint(GET, "/portfolio-returns/holding"),
      new Endpoint(GET, "/portfolio-returns/income"),

      new Endpoint(GET, "/portfolios"),
      new Endpoint(POST, "/portfolios"),
      new Endpoint(GET, "/portfolios/1"),
      new Endpoint(PUT, "/portfolios/1"),
      new Endpoint(DELETE, "/portfolios/1"),
      new Endpoint(GET, "/portfolios/1/logo"),
      new Endpoint(PUT, "/portfolios/1/logo"),
      new Endpoint(DELETE, "/portfolios/1/logo"),
      new Endpoint(GET, "/portfolios/1/securities/1/lots"),
      new Endpoint(GET, "/portfolios/1/transactions"),
      new Endpoint(POST, "/portfolios/1/transactions"),
      new Endpoint(GET, "/portfolios/1/transactions/1"),
      new Endpoint(PUT, "/portfolios/1/transactions/1"),
      new Endpoint(DELETE, "/portfolios/1/transactions/1"),

      new Endpoint(GET, "/securities"),
      new Endpoint(POST, "/securities"),
      new Endpoint(GET, "/securities/1"),
      new Endpoint(PUT, "/securities/1"),
      new Endpoint(DELETE, "/securities/1"),
      new Endpoint(GET, "/securities/1/cagr"),
      new Endpoint(GET, "/securities/1/historical-prices"),
      new Endpoint(GET, "/securities/1/historical-prices/config"),
      new Endpoint(POST, "/securities/1/historical-prices/config"),
      new Endpoint(PUT, "/securities/1/historical-prices/config"),
      new Endpoint(GET, "/securities/1/logo"),
      new Endpoint(PUT, "/securities/1/logo"),
      new Endpoint(DELETE, "/securities/1/logo"),
      new Endpoint(GET, "/securities/1/stock-splits"),
      new Endpoint(POST, "/securities/1/stock-splits"),

      new Endpoint(GET, "/third-party-access/access-requests"),
      new Endpoint(POST, "/third-party-access/access-requests"),
      new Endpoint(PUT, "/third-party-access/access-requests/1/decision"),
      new Endpoint(POST, "/third-party-access/challenges"),
      new Endpoint(GET, "/third-party-access/registration-requests"),
      new Endpoint(POST, "/third-party-access/registration-requests"),
      new Endpoint(PUT, "/third-party-access/registration-requests/1/decision"),
      new Endpoint(POST, "/third-party-access/registration-window"),
      new Endpoint(DELETE, "/third-party-access/registration-window"),
      new Endpoint(GET, "/third-party-access/third-party-apps"),
      new Endpoint(DELETE, "/third-party-access/third-party-apps/1"),
      new Endpoint(PUT, "/third-party-access/third-party-apps/1/permissions"),
      new Endpoint(DELETE, "/third-party-access/third-party-apps/1/session")
  };

  @Autowired
  private MockMvc mockMvc;

  @ParameterizedTest
  @MethodSource("endpointsWithAllowedOrigins")
  void request_fromAllowedOrigin_originAllowed(Endpoint endpoint, String origin) throws Exception {
    MockHttpServletResponse response = mockMvc.perform(request(endpoint.method(), endpoint.path()).header(ORIGIN, origin))
        .andReturn().getResponse();

    assertThat(response.getHeader(ACCESS_CONTROL_ALLOW_ORIGIN)).isEqualTo(origin);
  }

  @ParameterizedTest
  @FieldSource("ENDPOINTS")
  void request_fromOtherOrigin_noOriginAllowed(Endpoint endpoint) throws Exception {
    MockHttpServletResponse response = mockMvc.perform(request(endpoint.method(), endpoint.path()).header(ORIGIN, OTHER_ORIGIN))
        .andReturn().getResponse();

    assertThat(response.getHeader(ACCESS_CONTROL_ALLOW_ORIGIN)).isNull();
  }

  private static Stream<Arguments> endpointsWithAllowedOrigins() {
    return Arrays.stream(ENDPOINTS)
        .flatMap(endpoint -> ALLOWED_ORIGINS.stream().map(origin -> arguments(endpoint, origin)));
  }

  private record Endpoint(HttpMethod method, String path) {
  }
}
