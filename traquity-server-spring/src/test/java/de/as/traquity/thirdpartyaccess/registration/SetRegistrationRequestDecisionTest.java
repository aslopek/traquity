package de.as.traquity.thirdpartyaccess.registration;

import static de.as.traquity.common.authorization.TraquitySubject.REGISTRATION_REQUEST;
import static de.as.traquity.thirdpartyaccess.api.model.AccessDto.READ;
import static de.as.traquity.thirdpartyaccess.api.model.AccessDto.READ_WRITE;
import static de.as.traquity.thirdpartyaccess.api.model.AreaDto.PORTFOLIOS;
import static de.as.traquity.thirdpartyaccess.api.model.AreaDto.RETURNS;
import static de.as.traquity.thirdpartyaccess.api.model.RegistrationRequestDecisionTypeDto.ACCEPT;
import static de.as.traquity.thirdpartyaccess.api.model.RegistrationRequestDecisionTypeDto.REJECT;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.NOT_FOUND;
import static org.springframework.http.HttpStatus.NO_CONTENT;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.common.authorization.AuthenticatedThirdPartyApp;
import de.as.traquity.common.authorization.Permission;
import de.as.traquity.common.authorization.ThirdPartyAppAuthenticator;
import de.as.traquity.common.authorization.TraquityChannel;
import de.as.traquity.thirdpartyaccess.api.model.AccessDto;
import de.as.traquity.thirdpartyaccess.api.model.AreaDto;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationRequestDecisionDto;
import de.as.traquity.thirdpartyaccess.api.model.ThirdPartyAppPermissionDto;
import de.as.traquity.thirdpartyaccess.session.Session;
import de.as.traquity.thirdpartyaccess.session.SessionService;
import de.as.traquity.thirdpartyaccess.thirdpartyapp.Access;
import de.as.traquity.thirdpartyaccess.thirdpartyapp.Area;
import de.as.traquity.thirdpartyaccess.thirdpartyapp.ThirdPartyAppPermission;
import integration.IntegrationTest;
import integration.sql.TestDataQuery;
import integration.sql.ThirdPartyAppRow;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.FieldSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Breaks the rule never to arrange through a service: only {@link RegistrationDesk} knows the waiting registration request, so its
 * {@link RegistrationDesk#openRegistrationWindow(OffsetDateTime)}, {@link RegistrationDesk#admit(RegistrationDeskEntry, OffsetDateTime)}
 * and {@link RegistrationDesk#take(long)} have to be used for arranging the tests.
 *
 * <p>Breaks the rule that nothing under test witnesses itself: only {@link RegistrationDesk} knows the waiting registration request, so
 * using its {@link RegistrationDesk#findWaiting()} is the only way to make an assertion on it. Only {@link SessionService} knows the
 * sessions, so using its {@link SessionService#getExpirationsByThirdPartyAppId()} is the only way to make an assertion on the existence of
 * a created session. Only {@link ThirdPartyAppAuthenticator#authenticate(String)} returns the permissions of a session.
 */
@IntegrationTest
class SetRegistrationRequestDecisionTest {

  private static final String ENDPOINT = "/third-party-access/registration-requests/{requestId}/decision";
  private static final long REQUEST_ID = 5;
  private static final long NEXT_THIRD_PARTY_APP_ID = 3;
  private static final OffsetDateTime NOW = OffsetDateTime.parse("2026-12-28T11:00:00Z");

  private static final List<Arguments> GRANTED_PERMISSIONS = List.of(
      arguments(AreaDto.SECURITIES, READ, Set.of(Permission.SECURITIES_READ)),
      arguments(AreaDto.SECURITIES, READ_WRITE, Set.of(Permission.SECURITIES_READ, Permission.SECURITIES_WRITE)),
      arguments(AreaDto.HISTORICAL_SECURITY_PRICES, READ, Set.of(Permission.HISTORICAL_SECURITY_PRICES_READ)),
      arguments(AreaDto.HISTORICAL_SECURITY_PRICES, READ_WRITE,
          Set.of(Permission.HISTORICAL_SECURITY_PRICES_READ, Permission.HISTORICAL_SECURITY_PRICES_WRITE)),
      arguments(AreaDto.DIVIDEND_ANNOUNCEMENTS, READ, Set.of(Permission.DIVIDEND_ANNOUNCEMENTS_READ)),
      arguments(AreaDto.DIVIDEND_ANNOUNCEMENTS, READ_WRITE,
          Set.of(Permission.DIVIDEND_ANNOUNCEMENTS_READ, Permission.DIVIDEND_ANNOUNCEMENTS_WRITE)),
      arguments(PORTFOLIOS, READ, Set.of(Permission.PORTFOLIOS_READ)),
      arguments(PORTFOLIOS, READ_WRITE, Set.of(Permission.PORTFOLIOS_READ, Permission.PORTFOLIOS_WRITE)),
      arguments(AreaDto.TRANSACTIONS, READ, Set.of(Permission.TRANSACTIONS_READ)),
      arguments(AreaDto.TRANSACTIONS, READ_WRITE, Set.of(Permission.TRANSACTIONS_READ, Permission.TRANSACTIONS_WRITE)),
      arguments(AreaDto.HOLDINGS, READ, Set.of(Permission.HOLDINGS_READ)),
      arguments(AreaDto.DIVIDENDS, READ, Set.of(Permission.DIVIDENDS_READ)),
      arguments(RETURNS, READ, Set.of(Permission.RETURNS_READ)),
      arguments(AreaDto.CURRENCIES, READ, Set.of(Permission.CURRENCIES_READ)),
      arguments(AreaDto.OWN_SETTINGS, READ_WRITE, Set.of(Permission.OWN_SETTINGS_READ, Permission.OWN_SETTINGS_WRITE)));

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @MockitoBean
  private Clock clock;

  @MockitoSpyBean
  private TraquityChannel traquityChannel;

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private RegistrationDesk registrationDesk;

  @Autowired
  private SessionService sessionService;

  @Autowired
  private ThirdPartyAppAuthenticator thirdPartyAppAuthenticator;

  private CompletableFuture<Session> outcome;
  private RegistrationRequestDecisionDto requestBody;

  @BeforeEach
  void beforeEach() {
    when(clock.instant()).thenReturn(Instant.parse("2026-12-28T11:00:00Z"));
    when(clock.getZone()).thenReturn(ZoneId.of("Europe/Berlin"));

    outcome = new CompletableFuture<>();
    registrationDesk.take(REQUEST_ID);
    registrationDesk.openRegistrationWindow(NOW.plusMinutes(1));
    registrationDesk.admit(
        new RegistrationDeskEntry(new WaitingRegistrationRequest(REQUEST_ID, "New App", "7GSB J23W"), ThirdPartyAppKeyPair.publicKey(),
            outcome), NOW);

    requestBody = new RegistrationRequestDecisionDto(ACCEPT);
    requestBody.setPermissions(List.of(
        new ThirdPartyAppPermissionDto(PORTFOLIOS, READ_WRITE),
        new ThirdPartyAppPermissionDto(RETURNS, READ)));
  }

  @Test
  void setRegistrationRequestDecision_accept_ok() throws Exception {
    runAcceptTestCase(
        new ThirdPartyAppPermission(Area.PORTFOLIOS, Access.READ_WRITE),
        new ThirdPartyAppPermission(Area.RETURNS, Access.READ));
  }

  @Test
  void setRegistrationRequestDecision_acceptWithoutPermissions_noneStored() throws Exception {
    requestBody.setPermissions(List.of());
    runAcceptTestCase();
  }

  @ParameterizedTest
  @FieldSource("GRANTED_PERMISSIONS")
  void setRegistrationRequestDecision_accept_sessionHasPermissions(AreaDto area, AccessDto access, Set<Permission> expectedPermissions)
      throws Exception {
    requestBody.setPermissions(List.of(new ThirdPartyAppPermissionDto(area, access)));

    putDecision(REQUEST_ID, NO_CONTENT);

    assertThat(thirdPartyAppAuthenticator.authenticate(outcome.join().token()))
        .isEqualTo(new AuthenticatedThirdPartyApp(NEXT_THIRD_PARTY_APP_ID, expectedPermissions));
  }

  @Test
  void setRegistrationRequestDecision_acceptSeveralAreas_sessionHasPermissionsOfEveryArea() throws Exception {
    putDecision(REQUEST_ID, NO_CONTENT);

    assertThat(thirdPartyAppAuthenticator.authenticate(outcome.join().token())).isEqualTo(new AuthenticatedThirdPartyApp(
        NEXT_THIRD_PARTY_APP_ID, Set.of(Permission.PORTFOLIOS_READ, Permission.PORTFOLIOS_WRITE, Permission.RETURNS_READ)));
  }

  @ParameterizedTest
  @CsvSource({
      "HOLDINGS, READ_WRITE",
      "DIVIDENDS, READ_WRITE",
      "RETURNS, READ_WRITE",
      "CURRENCIES, READ_WRITE",
      "OWN_SETTINGS, READ"
  })
  void setRegistrationRequestDecision_acceptWithAccessNotOffered_badRequest(AreaDto area, AccessDto access) throws Exception {
    requestBody.setPermissions(List.of(new ThirdPartyAppPermissionDto(area, access)));
    runNegativeTestCase(REQUEST_ID, BAD_REQUEST);
  }

  @Test
  void setRegistrationRequestDecision_acceptWithAreaListedTwice_badRequest() throws Exception {
    requestBody.setPermissions(List.of(
        new ThirdPartyAppPermissionDto(PORTFOLIOS, READ),
        new ThirdPartyAppPermissionDto(PORTFOLIOS, READ_WRITE)));
    runNegativeTestCase(REQUEST_ID, BAD_REQUEST);
  }

  @Test
  void setRegistrationRequestDecision_acceptWithPermissionsNull_badRequest() throws Exception {
    requestBody.setPermissions(null);
    runNegativeTestCase(REQUEST_ID, BAD_REQUEST);
  }

  @Test
  void setRegistrationRequestDecision_noDecision_badRequest() throws Exception {
    requestBody.setDecision(null);
    runNegativeTestCase(REQUEST_ID, BAD_REQUEST);
  }

  @Test
  void setRegistrationRequestDecision_acceptUnknownRequest_notFound() throws Exception {
    runNegativeTestCase(REQUEST_ID + 1, NOT_FOUND);
  }

  @Test
  void setRegistrationRequestDecision_rejectUnknownRequest_notFound() throws Exception {
    requestBody.setDecision(REJECT);
    runNegativeTestCase(REQUEST_ID + 1, NOT_FOUND);
  }

  @Test
  void setRegistrationRequestDecision_reject_nothingStored() throws Exception {
    requestBody.setDecision(REJECT);
    runRejectTestCase();
  }

  @Test
  void setRegistrationRequestDecision_rejectWithAreaListedTwice_permissionsIgnored() throws Exception {
    requestBody.setDecision(REJECT);
    requestBody.setPermissions(List.of(new ThirdPartyAppPermissionDto(PORTFOLIOS, READ), new ThirdPartyAppPermissionDto(PORTFOLIOS, READ)));
    runRejectTestCase();
  }

  private void runAcceptTestCase(ThirdPartyAppPermission... expectedPermissions) throws Exception {
    putDecision(REQUEST_ID, NO_CONTENT);

    assertThat(TestDataQuery.getThirdPartyAppCount()).isEqualTo(3);
    ThirdPartyAppRow stored = TestDataQuery.getThirdPartyApp(NEXT_THIRD_PARTY_APP_ID);
    assertThat(stored.name()).isEqualTo("New App");
    assertThat(stored.publicKey()).isEqualTo(ThirdPartyAppKeyPair.publicKey());
    assertThat(stored.version()).isZero();
    assertThat(stored.permissions()).containsExactlyInAnyOrder(expectedPermissions);

    assertThat(outcome).isCompleted();
    Session session = outcome.join();
    assertThat(session.thirdPartyAppId()).isEqualTo(NEXT_THIRD_PARTY_APP_ID);
    assertThat(session.token()).matches("[A-Za-z0-9_-]{43}");
    assertThat(sessionService.getExpirationsByThirdPartyAppId())
        .containsExactly(Map.entry(NEXT_THIRD_PARTY_APP_ID, OffsetDateTime.parse("2026-12-28T20:00:00+01:00")));

    assertThat(registrationDesk.findWaiting()).isEmpty();
    verify(traquityChannel, times(1)).send(REGISTRATION_REQUEST);
  }

  private void runRejectTestCase() throws Exception {
    putDecision(REQUEST_ID, NO_CONTENT);

    assertThat(TestDataQuery.getThirdPartyAppCount()).isEqualTo(2);
    assertThat(outcome).isCompletedWithValue(null);
    assertThat(registrationDesk.findWaiting()).isEmpty();
    verify(traquityChannel, times(1)).send(REGISTRATION_REQUEST);
  }

  private void runNegativeTestCase(long requestId, HttpStatus expectedStatus) throws Exception {
    putDecision(requestId, expectedStatus);

    assertThat(TestDataQuery.getThirdPartyAppCount()).isEqualTo(2);
    assertThat(outcome).isNotDone();
    assertThat(registrationDesk.findWaiting()).map(RegistrationDeskEntry::request).map(WaitingRegistrationRequest::id).hasValue(REQUEST_ID);
    verify(traquityChannel, times(0)).send(any());
  }

  private void putDecision(long requestId, HttpStatus expectedStatus) throws Exception {
    mockMvc.perform(
            put(ENDPOINT, requestId).contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsBytes(requestBody)))
        .andExpect(status().is(expectedStatus.value()));
  }
}
