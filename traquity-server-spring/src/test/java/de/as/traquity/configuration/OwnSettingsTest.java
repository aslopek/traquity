package de.as.traquity.configuration;

import static de.as.traquity.common.authorization.Permission.OWN_SETTINGS_READ;
import static de.as.traquity.common.authorization.Permission.OWN_SETTINGS_WRITE;
import static java.util.stream.Collectors.toMap;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;
import static org.mockito.Mockito.doReturn;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.http.MediaType.TEXT_PLAIN;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import de.as.traquity.common.authorization.AuthenticatedThirdPartyApp;
import de.as.traquity.common.authorization.ThirdPartyAppAuthenticator;
import integration.IntegrationTest;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class OwnSettingsTest {

  private static final String TOKEN = "third-party-app-token";
  private static final long THIRD_PARTY_APP_ID = 2;

  @MockitoSpyBean
  private ThirdPartyAppAuthenticator thirdPartyAppAuthenticator;

  @Autowired
  private ClientConfigurationRepository clientConfigurationRepository;

  @Autowired
  private MockMvc mockMvc;

  @BeforeEach
  void beforeEach() {
    doReturn(new AuthenticatedThirdPartyApp(THIRD_PARTY_APP_ID, Set.of(OWN_SETTINGS_READ, OWN_SETTINGS_WRITE)))
        .when(thirdPartyAppAuthenticator).authenticate(TOKEN);
  }

  @Test
  void getClientConfig_ownId_ok() throws Exception {
    perform(GET, "/config/clients/2").andExpect(status().isOk()).andExpect(content().json("{\"layout\":\"compact\",\"columns\":\"3\"}"));
  }

  @Test
  void getClientConfigValue_ownId_ok() throws Exception {
    perform(GET, "/config/clients/2/layout").andExpect(status().isOk()).andExpect(content().string("compact"));
  }

  @Test
  void setClientConfigValue_ownId_ok() throws Exception {
    perform(PUT, "/config/clients/2/layout").andExpect(status().isNoContent());
    assertThat(getSettings("2")).isEqualTo(Map.of("layout", "new-value", "columns", "3"));
  }

  @Test
  void deleteClientConfigValue_ownId_ok() throws Exception {
    perform(DELETE, "/config/clients/2/layout").andExpect(status().isNoContent());
    assertThat(getSettings("2")).isEqualTo(Map.of("columns", "3"));
  }

  @Test
  void deleteClientConfig_ownId_ok() throws Exception {
    long count = clientConfigurationRepository.count();
    perform(DELETE, "/config/clients/2").andExpect(status().isNoContent());
    assertThat(getSettings("2")).isEmpty();
    assertThat(clientConfigurationRepository.count()).isEqualTo(count - 2);
  }

  @ParameterizedTest
  @MethodSource("requestsForAnotherClient")
  void request_idOfAnotherClient_forbidden(HttpMethod method, String path) throws Exception {
    long count = clientConfigurationRepository.count();
    perform(method, path).andExpect(status().isForbidden());
    assertThat(getSettings("some-client")).isEqualTo(Map.of("some-key", "123", "some-other-key", "abc"));
    assertThat(clientConfigurationRepository.count()).isEqualTo(count);
  }

  private ResultActions perform(HttpMethod method, String path) throws Exception {
    return mockMvc.perform(request(method, path).header(AUTHORIZATION, "Bearer " + TOKEN).contentType(TEXT_PLAIN).content("new-value"));
  }

  private Map<String, String> getSettings(String clientId) {
    return clientConfigurationRepository.findAllByClientId(clientId).stream()
        .collect(toMap(ClientConfigurationEntity::getConfigKey, ClientConfigurationEntity::getConfigValue));
  }

  private static Stream<Arguments> requestsForAnotherClient() {
    return Stream.of(
        arguments(GET, "/config/clients/some-client"),
        arguments(DELETE, "/config/clients/some-client"),
        arguments(GET, "/config/clients/some-client/some-key"),
        arguments(PUT, "/config/clients/some-client/some-key"),
        arguments(DELETE, "/config/clients/some-client/some-key"));
  }
}
