package de.as.traquity.thirdpartyaccess.session;

import static de.as.traquity.common.authorization.Permission.PORTFOLIOS_READ;
import static org.mockito.Mockito.when;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.HttpStatus.OK;
import static org.springframework.http.HttpStatus.UNAUTHORIZED;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import integration.IntegrationTest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Breaks the rule never to arrange through a service: only {@link SessionService} knows the sessions, so its
 * {@link SessionService#createSession(long, Set)} has to be used for arranging the tests.
 */
@IntegrationTest
class SessionTokenTest {

  private static final Instant NOW = Instant.parse("2026-12-28T11:00:00Z");
  private static final Duration LIFETIME = Duration.ofHours(8);

  @MockitoBean
  private Clock clock;

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private SessionService sessionService;

  private String token;

  @BeforeEach
  void beforeEach() {
    when(clock.getZone()).thenReturn(ZoneId.of("Europe/Berlin"));
    when(clock.instant()).thenReturn(NOW);
    token = sessionService.createSession(1, Set.of(PORTFOLIOS_READ)).token();
  }

  @Test
  void request_sessionToken_ok() throws Exception {
    getPortfolios(token, OK);
  }

  @Test
  void request_sessionTokenJustBeforeExpiry_ok() throws Exception {
    when(clock.instant()).thenReturn(NOW.plus(LIFETIME).minusNanos(1));
    getPortfolios(token, OK);
  }

  @Test
  void request_expiredSessionToken_unauthorized() throws Exception {
    when(clock.instant()).thenReturn(NOW.plus(LIFETIME));
    getPortfolios(token, UNAUTHORIZED);
  }

  @Test
  void request_replacedSessionToken_unauthorized() throws Exception {
    String newToken = sessionService.createSession(1, Set.of(PORTFOLIOS_READ)).token();
    getPortfolios(token, UNAUTHORIZED);
    getPortfolios(newToken, OK);
  }

  @Test
  void request_anotherAppGetsSession_ok() throws Exception {
    sessionService.createSession(2, Set.of());
    getPortfolios(token, OK);
  }

  private void getPortfolios(String token, HttpStatus expectedStatus) throws Exception {
    mockMvc.perform(get("/portfolios").header(AUTHORIZATION, "Bearer " + token)).andExpect(status().is(expectedStatus.value()));
  }
}
