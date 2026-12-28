package de.as.traquity.thirdpartyaccess.challenge;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.thirdpartyaccess.api.model.ChallengeReadDto;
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
 * Breaks the rule that nothing under test witnesses itself: only {@link ChallengeService} knows the unused challenges, so using its
 * {@link ChallengeService#redeemChallenge(Challenge)} is the only way to make an assertion on the existence of a created challenge.
 */
@IntegrationTest
class CreateChallengeTest {

  private static final String ENDPOINT = "/third-party-access/challenges";
  private static final OffsetDateTime IN_ONE_MINUTE = OffsetDateTime.parse("2026-12-28T11:01:00Z");

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @MockitoBean
  private Clock clock;

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private ChallengeService challengeService;

  @BeforeEach
  void beforeEach() {
    when(clock.instant()).thenReturn(Instant.parse("2026-12-28T11:00:00Z"));
    when(clock.getZone()).thenReturn(ZoneId.of("Europe/Berlin"));
  }

  @Test
  void createChallenge_ok() throws Exception {
    byte[] challenge = createChallenge();

    assertThat(challenge).hasSize(32);
    when(clock.instant()).thenReturn(IN_ONE_MINUTE.minusNanos(1).toInstant());
    assertThatCode(() -> challengeService.redeemChallenge(new Challenge(challenge))).doesNotThrowAnyException();
  }

  private byte[] createChallenge() throws Exception {
    MvcResult mvcResult = mockMvc.perform(post(ENDPOINT)).andExpect(status().isCreated()).andReturn();
    return objectMapper.readValue(mvcResult.getResponse().getContentAsString(), ChallengeReadDto.class).getChallenge();
  }
}
