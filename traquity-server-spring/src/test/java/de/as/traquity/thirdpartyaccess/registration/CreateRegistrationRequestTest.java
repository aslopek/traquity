package de.as.traquity.thirdpartyaccess.registration;

import static de.as.traquity.common.authorization.TraquitySubject.REGISTRATION_REQUEST;
import static java.util.concurrent.TimeUnit.SECONDS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.http.HttpStatus.BAD_REQUEST;
import static org.springframework.http.HttpStatus.CONFLICT;
import static org.springframework.http.HttpStatus.FORBIDDEN;
import static org.springframework.http.HttpStatus.UNAUTHORIZED;
import static org.springframework.test.context.jdbc.SqlMergeMode.MergeMode.MERGE;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.common.authorization.TraquityChannel;
import de.as.traquity.common.tls.ServerIdentity;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationRequestCreateDto;
import de.as.traquity.thirdpartyaccess.api.model.SessionReadDto;
import de.as.traquity.thirdpartyaccess.challenge.ChallengeService;
import de.as.traquity.thirdpartyaccess.session.Session;
import integration.IntegrationTest;
import integration.sql.TestDataQuery;
import java.security.KeyPairGenerator;
import java.security.spec.ECGenParameterSpec;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.function.Consumer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.ContextClosedEvent;
import org.springframework.context.support.GenericApplicationContext;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlMergeMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

/**
 * Breaks the rule never to arrange through a service: only {@link ChallengeService} can issue a challenge, so its
 * {@link ChallengeService#createChallenge()} has to be used for arranging the tests. Only {@link RegistrationDesk} knows the registration
 * window and the waiting registration request, so its {@link RegistrationDesk#openRegistrationWindow(OffsetDateTime)},
 * {@link RegistrationDesk#closeRegistrationWindow()}, {@link RegistrationDesk#admit(RegistrationDeskEntry, OffsetDateTime)},
 * {@link RegistrationDesk#findWaiting()} and {@link RegistrationDesk#take(long)} have to be used as well.
 *
 * <p>Breaks the rule that nothing under test witnesses itself: only {@link RegistrationDesk} knows the registration window and the waiting
 * registration request, so using its {@link RegistrationDesk#isOpen(OffsetDateTime)} and {@link RegistrationDesk#findWaiting()} is the only
 * way to make an assertion on them.
 */
@IntegrationTest
class CreateRegistrationRequestTest {

  private static final String ENDPOINT = "/third-party-access/registration-requests";
  private static final String LABEL = "TraQuity registration request v1";
  private static final String VERIFICATION_CODE = "4JZI X6TA";
  private static final byte[] FINGERPRINT = HexFormat.of().parseHex("0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20");
  private static final OffsetDateTime NOW = OffsetDateTime.parse("2026-12-28T11:00:00+01:00");

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @MockitoBean
  private Clock clock;

  @MockitoBean
  private ServerIdentity serverIdentity;

  @MockitoBean
  private RegistrationTimeLimits timeLimits;

  @MockitoSpyBean
  private TraquityChannel traquityChannel;

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private ApplicationEventPublisher eventPublisher;

  @Autowired
  private ChallengeService challengeService;

  @Autowired
  private RegistrationDesk registrationDesk;

  private byte[] challenge;
  private RegistrationRequestCreateDto requestBody;

  @BeforeEach
  void beforeEach() throws Exception {
    when(clock.instant()).thenReturn(NOW.toInstant());
    when(clock.getZone()).thenReturn(ZoneId.of("Europe/Berlin"));
    when(serverIdentity.toFingerprint()).thenReturn(FINGERPRINT);
    when(timeLimits.decision()).thenReturn(Duration.ofMinutes(1));
    registrationDesk.findWaiting().ifPresent(waiting -> registrationDesk.take(waiting.request().id()));
    registrationDesk.openRegistrationWindow(NOW.plusMinutes(1));
    challenge = challengeService.createChallenge().value();

    requestBody = new RegistrationRequestCreateDto();
    requestBody.setName("New App");
    requestBody.setPublicKey(ThirdPartyAppKeyPair.publicKey());
    requestBody.setChallenge(challenge);
    requestBody.setProof(ThirdPartyAppKeyPair.sign(LABEL, challenge, FINGERPRINT));
  }

  @Test
  void createRegistrationRequest_accepted_ok() throws Exception {
    MvcResult mvcResult = postRegistrationRequestAnd("New App", waiting -> waiting.outcome().complete(new Session(7, "some-token")))
        .andExpect(status().isCreated())
        .andReturn();

    assertThat(objectMapper.readValue(mvcResult.getResponse().getContentAsString(), SessionReadDto.class))
        .isEqualTo(new SessionReadDto(7L, "some-token"));
  }

  @Test
  void createRegistrationRequest_nameWithSurroundingWhitespace_trimmed() throws Exception {
    requestBody.setName("\u00A0 New App\u2003");
    postRegistrationRequestAnd("New App", waiting -> waiting.outcome().complete(new Session(7, "some-token")))
        .andExpect(status().isCreated());
  }

  @Test
  void createRegistrationRequest_nameOf64Characters_ok() throws Exception {
    requestBody.setName("n".repeat(64));
    postRegistrationRequestAnd("n".repeat(64), waiting -> waiting.outcome().complete(new Session(7, "some-token")))
        .andExpect(status().isCreated());
  }

  @Test
  void createRegistrationRequest_rejected_forbidden() throws Exception {
    ResultActions response = postRegistrationRequestAnd("New App", waiting -> waiting.outcome().complete(null));

    verifyRejection(response, FORBIDDEN);
  }

  @Test
  void createRegistrationRequest_undecidedUntilTheTimeLimit_forbidden() throws Exception {
    when(timeLimits.decision()).thenReturn(Duration.ofSeconds(1));
    ResultActions response = postRegistrationRequestAnd("New App", waiting -> {});

    verifyRejection(response, FORBIDDEN);
    assertThat(registrationDesk.findWaiting()).isEmpty();
    verify(traquityChannel, times(2)).send(REGISTRATION_REQUEST);
  }

  @Test
  void createRegistrationRequest_undecidedUntilTheShutdown_forbidden() throws Exception {
    ResultActions response = postRegistrationRequestAnd("New App",
        waiting -> eventPublisher.publishEvent(new ContextClosedEvent(new GenericApplicationContext())));

    verifyRejection(response, FORBIDDEN);
    assertThat(registrationDesk.findWaiting()).isEmpty();
  }

  @Test
  void createRegistrationRequest_registrationWindowClosed_forbidden() throws Exception {
    registrationDesk.closeRegistrationWindow();

    verifyRejection(postRegistrationRequest(), FORBIDDEN);
    assertThat(registrationDesk.findWaiting()).isEmpty();
  }

  @Test
  void createRegistrationRequest_registrationWindowTimedOut_forbidden() throws Exception {
    registrationDesk.openRegistrationWindow(NOW);

    verifyRejection(postRegistrationRequest(), FORBIDDEN);
    assertThat(registrationDesk.findWaiting()).isEmpty();
  }

  @Test
  void createRegistrationRequest_anotherRequestIsWaiting_forbidden() throws Exception {
    RegistrationDeskEntry other =
        new RegistrationDeskEntry(new WaitingRegistrationRequest(5, "Other App", "7GSB J23W"), new byte[]{1}, new CompletableFuture<>());
    registrationDesk.admit(other, NOW);
    registrationDesk.openRegistrationWindow(NOW.plusMinutes(1));

    verifyRejection(postRegistrationRequest(), FORBIDDEN);
    assertThat(registrationDesk.findWaiting()).hasValue(other);
  }

  @ParameterizedTest
  @ValueSource(strings = {"", " ", "\u00A0\u2003", "New\tApp", "New App\n", "New\u202EApp", "New\u200BApp"})
  void createRegistrationRequest_nameBlankOrWithForbiddenCharacter_badRequest(String name) throws Exception {
    requestBody.setName(name);
    runNegativeTestCase(BAD_REQUEST);
  }

  @Test
  void createRegistrationRequest_nameOf65Characters_badRequest() throws Exception {
    requestBody.setName("n".repeat(65));
    runNegativeTestCase(BAD_REQUEST);
  }

  @Test
  void createRegistrationRequest_noName_badRequest() throws Exception {
    requestBody.setName(null);
    runNegativeTestCase(BAD_REQUEST);
  }

  @ParameterizedTest
  @ValueSource(strings = {
      // the baseline's key with a compressed point
      "MDkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDIgAC+Jqj4om+swjmbdsjsfYusP1FliVXxxpt7t016/fPaT0=",
      // the baseline's key followed by another byte
      "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE+Jqj4om+swjmbdsjsfYusP1FliVXxxpt7t016/fPaT2d8aqdHpjcUH4r4zShgsFMvRb5KXIPA3wZlmKIgsZw0AA=",
      // a key on the curve P-384
      "MHYwEAYHKoZIzj0CAQYFK4EEACIDYgAEDG5sUsOZhdsm/GVdIaZvzHUBU2TvtgLMNt3rK7eCb+zIKh9GjNO1xO+Y9Gw2Hqn/w+jfHEbROdLanlyggwqulx5cs0EZ2Vbx"
          + "stXvoJ5zKz2XAB63+eQcOHfs7OX9Hxt/",
      // an Ed25519 key
      "MCowBQYDK2VwAyEAxFXNWNukD9Fc3S+uRIELZ4UcTsRPBfsQAx1pBuIlnjg=",
      "AQID"
  })
  void createRegistrationRequest_publicKeyIsNoEncodedP256Key_badRequest(String publicKey) throws Exception {
    requestBody.setPublicKey(Base64.getDecoder().decode(publicKey));
    runNegativeTestCase(BAD_REQUEST);
  }

  @Test
  void createRegistrationRequest_proofLabeledForAccessRequest_unauthorized() throws Exception {
    requestBody.setProof(ThirdPartyAppKeyPair.sign("TraQuity access request v1", challenge, FINGERPRINT));
    runNegativeTestCase(UNAUTHORIZED);
  }

  @Test
  void createRegistrationRequest_proofForAnotherChallenge_unauthorized() throws Exception {
    requestBody.setProof(ThirdPartyAppKeyPair.sign(LABEL, new byte[]{3, 2, 1}, FINGERPRINT));
    runNegativeTestCase(UNAUTHORIZED);
  }

  @Test
  void createRegistrationRequest_proofForAnotherCertificate_unauthorized() throws Exception {
    requestBody.setProof(ThirdPartyAppKeyPair.sign(LABEL, challenge, new byte[32]));
    runNegativeTestCase(UNAUTHORIZED);
  }

  @Test
  void createRegistrationRequest_proofByAnotherKey_unauthorized() throws Exception {
    KeyPairGenerator keyPairGenerator = KeyPairGenerator.getInstance("EC");
    keyPairGenerator.initialize(new ECGenParameterSpec("secp256r1"));
    requestBody.setPublicKey(keyPairGenerator.generateKeyPair().getPublic().getEncoded());
    runNegativeTestCase(UNAUTHORIZED);
  }

  @Test
  void createRegistrationRequest_failedProof_challengeIsUsedUp() throws Exception {
    byte[] validProof = requestBody.getProof();
    requestBody.setProof(new byte[]{1});
    runNegativeTestCase(UNAUTHORIZED);

    requestBody.setProof(validProof);
    runNegativeTestCase(UNAUTHORIZED);
  }

  @Test
  void createRegistrationRequest_unknownChallenge_unauthorized() throws Exception {
    byte[] unknown = {1, 2, 3};
    requestBody.setChallenge(unknown);
    requestBody.setProof(ThirdPartyAppKeyPair.sign(LABEL, unknown, FINGERPRINT));
    runNegativeTestCase(UNAUTHORIZED);
  }

  @Test
  void createRegistrationRequest_expiredChallenge_unauthorized() throws Exception {
    registrationDesk.openRegistrationWindow(NOW.plusMinutes(2));
    when(clock.instant()).thenReturn(NOW.plusMinutes(1).toInstant());
    runNegativeTestCase(UNAUTHORIZED);
  }

  @Test
  void createRegistrationRequest_nameTakenIgnoringCase_conflict() throws Exception {
    requestBody.setName("tRAqUITY cli");
    runNegativeTestCase(CONFLICT);
  }

  @Test
  void createRegistrationRequest_nameTakenAndFailedProof_unauthorized() throws Exception {
    requestBody.setName("TraQuity CLI");
    requestBody.setProof(new byte[]{1});
    runNegativeTestCase(UNAUTHORIZED);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO THIRD_PARTY_APP(NAME, PUBLIC_KEY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES ('Registered App',
              X'3059301306072A8648CE3D020106082A8648CE3D03010703420004F89AA3E289BEB308E66DDB23B1F62EB0FD4596'
              '2557C71A6DEEDD35EBF7CF693D9DF1AA9D1E98DC507E2BE334A182C14CBD16F929720F037C1996628882C670D0',
              CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void createRegistrationRequest_publicKeyTaken_conflict() throws Exception {
    runNegativeTestCase(CONFLICT);
  }

  private void runNegativeTestCase(HttpStatus expectedStatus) throws Exception {
    verifyRejection(postRegistrationRequest(), expectedStatus);
    assertThat(registrationDesk.findWaiting()).isEmpty();
    assertThat(registrationDesk.isOpen(NOW)).isTrue();
    verify(traquityChannel, times(0)).send(any());
  }

  private ResultActions postRegistrationRequestAnd(String expectedName, Consumer<RegistrationDeskEntry> decision) throws Exception {
    return postRegistrationRequestAnd(expectedName, VERIFICATION_CODE, decision);
  }

  private ResultActions postRegistrationRequestAnd(String expectedName, String expectedVerificationCode,
      Consumer<RegistrationDeskEntry> decision) throws Exception {
    long numberOfThirdPartyApps = TestDataQuery.getThirdPartyAppCount();
    CompletableFuture<ResultActions> response = new CompletableFuture<>();
    Thread.ofVirtual().start(() -> {
      try {
        response.complete(postRegistrationRequest());
      } catch (Exception e) {
        response.completeExceptionally(e);
      }
    });
    RegistrationDeskEntry waiting = await().until(registrationDesk::findWaiting, Optional::isPresent).orElseThrow();

    assertThat(waiting.request().name()).isEqualTo(expectedName);
    assertThat(waiting.request().verificationCode()).isEqualTo(expectedVerificationCode);
    assertThat(waiting.publicKey()).isEqualTo(ThirdPartyAppKeyPair.publicKey());
    assertThat(response).isNotDone();
    await().untilAsserted(() -> verify(traquityChannel, times(1)).send(REGISTRATION_REQUEST));

    decision.accept(waiting);
    ResultActions decidedResponse = response.get(5, SECONDS);

    assertThat(TestDataQuery.getThirdPartyAppCount()).isEqualTo(numberOfThirdPartyApps);
    registrationDesk.take(waiting.request().id());
    assertThat(registrationDesk.isOpen(NOW)).isFalse();
    return decidedResponse;
  }

  private ResultActions postRegistrationRequest() throws Exception {
    return mockMvc.perform(post(ENDPOINT).contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsBytes(requestBody)));
  }

  private static void verifyRejection(ResultActions response, HttpStatus expectedStatus) throws Exception {
    MvcResult mvcResult = response.andExpect(status().is(expectedStatus.value())).andReturn();
    assertThat(mvcResult.getResponse().getContentAsString()).isEmpty();
  }
}
