package de.as.traquity.thirdpartyaccess.thirdpartyapp;

import static de.as.traquity.thirdpartyaccess.api.model.AccessDto.READ;
import static de.as.traquity.thirdpartyaccess.api.model.AccessDto.READ_WRITE;
import static de.as.traquity.thirdpartyaccess.api.model.AreaDto.HOLDINGS;
import static de.as.traquity.thirdpartyaccess.api.model.AreaDto.OWN_SETTINGS;
import static de.as.traquity.thirdpartyaccess.api.model.AreaDto.PORTFOLIOS;
import static de.as.traquity.thirdpartyaccess.api.model.AreaDto.TRANSACTIONS;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.thirdpartyaccess.api.model.ThirdPartyAppPermissionDto;
import de.as.traquity.thirdpartyaccess.api.model.ThirdPartyAppReadDto;
import de.as.traquity.thirdpartyaccess.session.SessionService;
import integration.IntegrationTest;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Breaks the rule never to arrange through a service: only {@link SessionService} can create a session, so it creates the ones shown here.
 */
@IntegrationTest
class GetThirdPartyAppsTest {

  private static final String ENDPOINT = "/third-party-access/third-party-apps";
  private static final OffsetDateTime NOW = OffsetDateTime.parse("2026-12-28T11:00:00Z");

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @MockitoBean
  private Clock clock;

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private ThirdPartyAppRepository thirdPartyAppRepository;

  @Autowired
  private SessionService sessionService;

  @BeforeEach
  void beforeEach() {
    when(clock.getZone()).thenReturn(ZoneId.of("Europe/Berlin"));
    // the session of the first app has expired in this very moment, the session of the second app lasts for another minute
    when(clock.instant()).thenReturn(NOW.minusHours(8).toInstant());
    sessionService.createSession(1, Set.of());
    when(clock.instant()).thenReturn(NOW.minusHours(8).plusMinutes(1).toInstant());
    sessionService.createSession(2, Set.of());
    when(clock.instant()).thenReturn(NOW.toInstant());
  }

  @Test
  void getThirdPartyApps_ok() throws Exception {
    List<ThirdPartyAppReadDto> responseBody = getThirdPartyApps();

    assertThat(responseBody).hasSize(2);
    assertThat(responseBody.get(0)).usingRecursiveComparison().ignoringCollectionOrder().isEqualTo(
        new ThirdPartyAppReadDto(1L, "TraQuity CLI", LocalDate.of(2026, 12, 1),
            List.of(new ThirdPartyAppPermissionDto(PORTFOLIOS, READ),
                new ThirdPartyAppPermissionDto(TRANSACTIONS, READ))));
    assertThat(responseBody.get(0).getSessionExpiresAt()).isNull();

    assertThat(responseBody.get(1)).usingRecursiveComparison().ignoringCollectionOrder().ignoringFields("sessionExpiresAt").isEqualTo(
        new ThirdPartyAppReadDto(2L, "Dashboard", LocalDate.of(2026, 12, 20),
            List.of(new ThirdPartyAppPermissionDto(HOLDINGS, READ),
                new ThirdPartyAppPermissionDto(OWN_SETTINGS, READ_WRITE))));
    assertThat(responseBody.get(1).getSessionExpiresAt()).isEqualTo("2026-12-28T11:01:00Z");
  }

  @Test
  void getThirdPartyApps_noneRegistered_emptyArray() throws Exception {
    thirdPartyAppRepository.deleteAll();

    assertThat(getThirdPartyApps()).isEmpty();
  }

  private List<ThirdPartyAppReadDto> getThirdPartyApps() throws Exception {
    MvcResult mvcResult = mockMvc.perform(get(ENDPOINT)).andExpect(status().isOk()).andReturn();
    return objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {
    });
  }
}
