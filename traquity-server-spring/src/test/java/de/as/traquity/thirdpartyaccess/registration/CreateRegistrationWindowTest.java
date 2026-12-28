package de.as.traquity.thirdpartyaccess.registration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationWindowDto;
import integration.IntegrationTest;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Breaks the rule never to arrange through a service: only {@link RegistrationDesk} knows the registration window, so its
 * {@link RegistrationDesk#openRegistrationWindow(OffsetDateTime)} and {@link RegistrationDesk#closeRegistrationWindow()} have to be used
 * for arranging the tests.
 *
 * <p>Breaks the rule that nothing under test witnesses itself: only {@link RegistrationDesk} knows the registration window, so using its
 * {@link RegistrationDesk#isOpen(OffsetDateTime)} is the only way to make an assertion on it.
 */
@IntegrationTest
class CreateRegistrationWindowTest {

  private static final String ENDPOINT = "/third-party-access/registration-window";
  private static final OffsetDateTime NOW = OffsetDateTime.parse("2026-12-28T11:00:00z");
  private static final OffsetDateTime IN_TWO_MINUTES = OffsetDateTime.parse("2026-12-28T11:02:00z");

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @MockitoBean
  private Clock clock;

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private RegistrationDesk registrationDesk;

  @BeforeEach
  void beforeEach() {
    when(clock.instant()).thenReturn(Instant.parse("2026-12-28T11:00:00Z"));
    when(clock.getZone()).thenReturn(ZoneId.of("Europe/Berlin"));
    registrationDesk.closeRegistrationWindow();
  }

  @Test
  void createRegistrationWindow_openForTwoMinutes() throws Exception {
    runPositiveTestCase();
  }

  @Test
  void createRegistrationWindow_alreadyOpen_openForTwoMinutesFromNow() throws Exception {
    registrationDesk.openRegistrationWindow(NOW.plusMinutes(1));
    runPositiveTestCase();
  }

  private void runPositiveTestCase() throws Exception {
    MvcResult mvcResult = mockMvc.perform(post(ENDPOINT)).andExpect(status().isCreated()).andReturn();

    RegistrationWindowDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), RegistrationWindowDto.class);
    assertThat(responseBody.getClosesAt()).isEqualTo(IN_TWO_MINUTES);
    assertThat(registrationDesk.isOpen(IN_TWO_MINUTES.minusNanos(1))).isTrue();
    assertThat(registrationDesk.isOpen(IN_TWO_MINUTES)).isFalse();
  }
}
