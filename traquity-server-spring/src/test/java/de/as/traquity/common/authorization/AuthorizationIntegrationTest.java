package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.Permission.CURRENCIES_READ;
import static de.as.traquity.common.authorization.Permission.DIVIDENDS_READ;
import static de.as.traquity.common.authorization.Permission.DIVIDEND_ANNOUNCEMENTS_READ;
import static de.as.traquity.common.authorization.Permission.DIVIDEND_ANNOUNCEMENTS_WRITE;
import static de.as.traquity.common.authorization.Permission.HISTORICAL_SECURITY_PRICES_READ;
import static de.as.traquity.common.authorization.Permission.HISTORICAL_SECURITY_PRICES_WRITE;
import static de.as.traquity.common.authorization.Permission.HOLDINGS_READ;
import static de.as.traquity.common.authorization.Permission.OWN_SETTINGS_READ;
import static de.as.traquity.common.authorization.Permission.OWN_SETTINGS_WRITE;
import static de.as.traquity.common.authorization.Permission.PORTFOLIOS_READ;
import static de.as.traquity.common.authorization.Permission.PORTFOLIOS_WRITE;
import static de.as.traquity.common.authorization.Permission.RETURNS_READ;
import static de.as.traquity.common.authorization.Permission.SECURITIES_READ;
import static de.as.traquity.common.authorization.Permission.SECURITIES_WRITE;
import static de.as.traquity.common.authorization.Permission.TRANSACTIONS_READ;
import static de.as.traquity.common.authorization.Permission.TRANSACTIONS_WRITE;
import static de.as.traquity.common.authorization.Permission.TRAQUITY_ADMIN;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.oneOf;
import static org.junit.jupiter.params.provider.Arguments.arguments;
import static org.mockito.Mockito.doReturn;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.HEAD;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.http.MediaType.IMAGE_PNG;
import static org.springframework.http.MediaType.TEXT_PLAIN;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Stream;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.FieldSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@SpringBootTest
@DirtiesContext
@Sql("/truncate.sql")
@AutoConfigureMockMvc
class AuthorizationIntegrationTest {

  private static final String ALLOWED_ORIGIN = "http://localhost:1234";
  private static final long THIRD_PARTY_APP_ID = 1;
  private static final String THIRD_PARTY_APP_TOKEN = "third-party-app-token";

  // holds the required fields of every request body that is a JSON object
  private static final String JSON_OBJECT = """
      {
        "name": "A",
        "version": 0,
        "currency": "EUR",
        "securities": [1, 2],
        "isin": "US0000000000",
        "symbols": [],
        "securityType": "STOCK",
        "exDate": "2026-01-01",
        "quantityOld": 1,
        "quantityNew": 2,
        "date": "2026-01-01",
        "securityId": 1,
        "transactionType": "BUY",
        "quantityOriginal": 1,
        "grossValue": 1,
        "isNew": true,
        "isActive": false,
        "dataSourceId": 1,
        "urlPattern": "A",
        "urlPatterns": [{"timespanInDays": 1, "urlPattern": "A"}],
        "requestHeaders": [],
        "jsonPathDate": "A",
        "jsonPathValue": "A",
        "dateFormat": {"format": "TIMESTAMP_SECONDS"},
        "currencyMappings": [],
        "marketCloseTimes": [{"time": "22:00:00", "timeZone": "UTC"}],
        "decision": "REJECT"
      }
      """;

  private static final Endpoint[] PROTECTED_ENDPOINTS = {
      new Endpoint(GET, "/admin/database", TRAQUITY_ADMIN),
      new Endpoint(GET, "/admin/dev-mode", TRAQUITY_ADMIN),
      new Endpoint(PUT, "/admin/dev-mode", TRAQUITY_ADMIN, APPLICATION_JSON, "true"),
      new Endpoint(GET, "/admin/pid", TRAQUITY_ADMIN),
      new Endpoint(GET, "/admin/third-party-licenses", TRAQUITY_ADMIN),

      new Endpoint(GET, "/config/clients/1", OWN_SETTINGS_READ),
      new Endpoint(DELETE, "/config/clients/1", OWN_SETTINGS_WRITE),
      new Endpoint(GET, "/config/clients/1/1", OWN_SETTINGS_READ),
      new Endpoint(PUT, "/config/clients/1/1", OWN_SETTINGS_WRITE, TEXT_PLAIN, "A"),
      new Endpoint(DELETE, "/config/clients/1/1", OWN_SETTINGS_WRITE),
      new Endpoint(GET, "/config/currencies", CURRENCIES_READ),
      new Endpoint(GET, "/config/currencies/default", CURRENCIES_READ),
      new Endpoint(GET, "/config/security-groups", SECURITIES_READ),
      new Endpoint(POST, "/config/security-groups", SECURITIES_WRITE),
      new Endpoint(PUT, "/config/security-groups/1", SECURITIES_WRITE),
      new Endpoint(DELETE, "/config/security-groups/1", SECURITIES_WRITE),

      new Endpoint(GET, "/historical-prices/data-sources", HISTORICAL_SECURITY_PRICES_READ),
      new Endpoint(POST, "/historical-prices/data-sources", HISTORICAL_SECURITY_PRICES_WRITE),
      new Endpoint(PUT, "/historical-prices/data-sources/1", HISTORICAL_SECURITY_PRICES_WRITE),
      new Endpoint(DELETE, "/historical-prices/data-sources/1", HISTORICAL_SECURITY_PRICES_WRITE),

      new Endpoint(GET, "/notifications/dividend-announcements", DIVIDEND_ANNOUNCEMENTS_READ),
      new Endpoint(PUT, "/notifications/dividend-announcements/1", DIVIDEND_ANNOUNCEMENTS_WRITE),
      new Endpoint(GET, "/notifications/dividend-announcements/configs", DIVIDEND_ANNOUNCEMENTS_READ),
      new Endpoint(GET, "/notifications/dividend-announcements/configs/1", DIVIDEND_ANNOUNCEMENTS_READ),
      new Endpoint(POST, "/notifications/dividend-announcements/configs/1", DIVIDEND_ANNOUNCEMENTS_WRITE),
      new Endpoint(PUT, "/notifications/dividend-announcements/configs/1", DIVIDEND_ANNOUNCEMENTS_WRITE),
      new Endpoint(DELETE, "/notifications/dividend-announcements/configs/1", DIVIDEND_ANNOUNCEMENTS_WRITE),
      new Endpoint(GET, "/notifications/dividend-announcements/data-sources", DIVIDEND_ANNOUNCEMENTS_READ),
      new Endpoint(POST, "/notifications/dividend-announcements/data-sources", DIVIDEND_ANNOUNCEMENTS_WRITE),
      new Endpoint(PUT, "/notifications/dividend-announcements/data-sources/1", DIVIDEND_ANNOUNCEMENTS_WRITE),
      new Endpoint(DELETE, "/notifications/dividend-announcements/data-sources/1", DIVIDEND_ANNOUNCEMENTS_WRITE),

      new Endpoint(GET, "/portfolio-dividends?portfolioIds=1", DIVIDENDS_READ),
      new Endpoint(GET, "/portfolio-holdings?portfolioIds=1", HOLDINGS_READ),
      new Endpoint(GET, "/portfolio-returns?portfolioIds=1", RETURNS_READ),
      new Endpoint(GET, "/portfolio-returns/holding?portfolioIds=1", RETURNS_READ),
      new Endpoint(GET, "/portfolio-returns/income?portfolioIds=1&securityIds=1&incomeTypes=DIVIDEND", RETURNS_READ),

      new Endpoint(GET, "/portfolios", PORTFOLIOS_READ),
      new Endpoint(POST, "/portfolios", PORTFOLIOS_WRITE),
      new Endpoint(GET, "/portfolios/1", PORTFOLIOS_READ),
      new Endpoint(PUT, "/portfolios/1", PORTFOLIOS_WRITE),
      new Endpoint(DELETE, "/portfolios/1", PORTFOLIOS_WRITE),
      new Endpoint(GET, "/portfolios/1/logo", PORTFOLIOS_READ),
      new Endpoint(PUT, "/portfolios/1/logo", PORTFOLIOS_WRITE, IMAGE_PNG, "A"),
      new Endpoint(DELETE, "/portfolios/1/logo", PORTFOLIOS_WRITE),
      new Endpoint(GET, "/portfolios/1/securities/1/lots", HOLDINGS_READ),
      new Endpoint(GET, "/portfolios/1/transactions", TRANSACTIONS_READ),
      new Endpoint(POST, "/portfolios/1/transactions", TRANSACTIONS_WRITE),
      new Endpoint(GET, "/portfolios/1/transactions/1", TRANSACTIONS_READ),
      new Endpoint(PUT, "/portfolios/1/transactions/1", TRANSACTIONS_WRITE),
      new Endpoint(DELETE, "/portfolios/1/transactions/1", TRANSACTIONS_WRITE),

      new Endpoint(GET, "/securities", SECURITIES_READ),
      new Endpoint(POST, "/securities", SECURITIES_WRITE),
      new Endpoint(GET, "/securities/1", SECURITIES_READ),
      new Endpoint(PUT, "/securities/1", SECURITIES_WRITE),
      new Endpoint(DELETE, "/securities/1", SECURITIES_WRITE),
      new Endpoint(GET, "/securities/1/cagr?startDate=2026-01-01", SECURITIES_READ),
      new Endpoint(GET, "/securities/1/historical-prices", HISTORICAL_SECURITY_PRICES_READ),
      new Endpoint(GET, "/securities/1/historical-prices/config", HISTORICAL_SECURITY_PRICES_READ),
      new Endpoint(POST, "/securities/1/historical-prices/config", HISTORICAL_SECURITY_PRICES_WRITE),
      new Endpoint(PUT, "/securities/1/historical-prices/config", HISTORICAL_SECURITY_PRICES_WRITE),
      new Endpoint(GET, "/securities/1/logo", SECURITIES_READ),
      new Endpoint(PUT, "/securities/1/logo", SECURITIES_WRITE, IMAGE_PNG, "A"),
      new Endpoint(DELETE, "/securities/1/logo", SECURITIES_WRITE),
      new Endpoint(GET, "/securities/1/stock-splits", SECURITIES_READ),
      new Endpoint(POST, "/securities/1/stock-splits?updateTransactions=true&updateHistoricalPrices=true", SECURITIES_WRITE),

      new Endpoint(GET, "/third-party-access/access-requests", TRAQUITY_ADMIN),
      new Endpoint(PUT, "/third-party-access/access-requests/1/decision", TRAQUITY_ADMIN),
      new Endpoint(GET, "/third-party-access/registration-requests", TRAQUITY_ADMIN),
      new Endpoint(PUT, "/third-party-access/registration-requests/1/decision", TRAQUITY_ADMIN),
      new Endpoint(POST, "/third-party-access/registration-window", TRAQUITY_ADMIN),
      new Endpoint(DELETE, "/third-party-access/registration-window", TRAQUITY_ADMIN),
      new Endpoint(GET, "/third-party-access/third-party-apps", TRAQUITY_ADMIN),
      new Endpoint(DELETE, "/third-party-access/third-party-apps/1", TRAQUITY_ADMIN),
      new Endpoint(PUT, "/third-party-access/third-party-apps/1/permissions", TRAQUITY_ADMIN),
      new Endpoint(DELETE, "/third-party-access/third-party-apps/1/session", TRAQUITY_ADMIN)
  };

  // these return 501 to every caller
  private static final Set<String> NOT_IMPLEMENTED_PATHS = Set.of(
      "/third-party-access/access-requests",
      "/third-party-access/access-requests/1/decision",
      "/third-party-access/third-party-apps/1",
      "/third-party-access/third-party-apps/1/permissions",
      "/third-party-access/third-party-apps/1/session");

  // %s stands for the valid token
  private static final List<String> MALFORMED_OR_UNKNOWN_TOKENS = List.of(
      "%s",
      "Basic %s",
      "Bearer%s",
      "Bearer  %s",
      "Bearer %sA",
      "Bearer \"%s\"",
      "Bearer",
      "Bearer ",
      "Bearer AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private TraquityToken traquityToken;

  @MockitoSpyBean
  private ThirdPartyAppAuthenticator thirdPartyAppAuthenticator;

  @ParameterizedTest
  @FieldSource("PROTECTED_ENDPOINTS")
  void request_toProtectedEndpoint_noToken_unauthorized(Endpoint endpoint) throws Exception {
    mockMvc.perform(request(endpoint.method(), endpoint.path())).andExpect(status().isUnauthorized());
  }

  @ParameterizedTest
  @MethodSource("protectedEndpointsWithMalformedOrUnknownTokens")
  void request_toProtectedEndpoint_malformedOrUnknownToken_unauthorized(Endpoint endpoint, String authorization) throws Exception {
    mockMvc.perform(request(endpoint.method(), endpoint.path()).header(AUTHORIZATION, authorization.formatted(traquityToken.toText())))
        .andExpect(status().isUnauthorized());
  }

  @ParameterizedTest
  @MethodSource("implementedEndpoints")
  void request_toProtectedEndpoint_thirdPartyAppWithoutPermission_forbidden(Endpoint endpoint) throws Exception {
    grantToThirdPartyApp(EnumSet.complementOf(EnumSet.of(endpoint.permission(), TRAQUITY_ADMIN)));
    mockMvc.perform(endpoint.toThirdPartyAppRequest()).andExpect(status().isForbidden());
  }

  @ParameterizedTest
  @MethodSource("grantableEndpoints")
  void request_toProtectedEndpoint_thirdPartyAppWithPermission_served(Endpoint endpoint) throws Exception {
    grantToThirdPartyApp(EnumSet.of(endpoint.permission()));
    mockMvc.perform(endpoint.toThirdPartyAppRequest()).andExpect(status().is(not(oneOf(401, 403))));
  }

  @ParameterizedTest
  @CsvSource({
      "/third-party-access/access-requests, 400",
      "/third-party-access/challenges, 201",
      "/third-party-access/registration-requests, 400"
  })
  void request_thirdPartyRegistrationAccess_noToken_served(String path, int expectedStatus) throws Exception {
    mockMvc.perform(request(POST, path).contentType(APPLICATION_JSON).content("{}")).andExpect(status().is(expectedStatus));
  }

  private void grantToThirdPartyApp(Set<Permission> permissions) {
    doReturn(new AuthenticatedThirdPartyApp(THIRD_PARTY_APP_ID, permissions))
        .when(thirdPartyAppAuthenticator).authenticate(THIRD_PARTY_APP_TOKEN);
  }

  private static Stream<Endpoint> grantableEndpoints() {
    return implementedEndpoints().filter(endpoint -> endpoint.permission() != TRAQUITY_ADMIN);
  }

  private static Stream<Endpoint> implementedEndpoints() {
    return Arrays.stream(PROTECTED_ENDPOINTS)
        .filter(endpoint -> !NOT_IMPLEMENTED_PATHS.contains(endpoint.path()))
        .flatMap(endpoint -> endpoint.method() == GET
            ? Stream.of(endpoint, new Endpoint(HEAD, endpoint.path(), endpoint.permission()))
            : Stream.of(endpoint));
  }

  private static Stream<Arguments> protectedEndpointsWithMalformedOrUnknownTokens() {
    return Arrays.stream(PROTECTED_ENDPOINTS)
        .flatMap(endpoint -> MALFORMED_OR_UNKNOWN_TOKENS.stream().map(token -> arguments(endpoint, token)));
  }

  private record Endpoint(HttpMethod method, String path, Permission permission, MediaType contentType, String body) {

    private Endpoint(HttpMethod method, String path, Permission permission) {
      this(method, path, permission, APPLICATION_JSON, JSON_OBJECT);
    }

    private MockHttpServletRequestBuilder toThirdPartyAppRequest() {
      return request(method, path).header(AUTHORIZATION, "Bearer " + THIRD_PARTY_APP_TOKEN).contentType(contentType).content(body);
    }
  }
}
