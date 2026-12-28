package de.as.traquity.thirdpartyaccess.registration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationRequestReadDto;
import integration.IntegrationTest;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Breaks the rule never to arrange through a service: only {@link RegistrationDesk} knows the waiting registration request, so its
 * {@link RegistrationDesk#openRegistrationWindow(OffsetDateTime)}, {@link RegistrationDesk#admit(RegistrationDeskEntry, OffsetDateTime)}
 * and {@link RegistrationDesk#take(long)} have to be used for arranging the tests.
 */
@IntegrationTest
class GetRegistrationRequestsTest {

  private static final String ENDPOINT = "/third-party-access/registration-requests";
  private static final long REQUEST_ID = 5;

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private RegistrationDesk registrationDesk;

  @BeforeEach
  void beforeEach() {
    registrationDesk.take(REQUEST_ID);
    OffsetDateTime now = OffsetDateTime.now();
    registrationDesk.openRegistrationWindow(now.plusMinutes(1));
    registrationDesk.admit(
        new RegistrationDeskEntry(new WaitingRegistrationRequest(REQUEST_ID, "New App", "7GSB J23W"), ThirdPartyAppKeyPair.publicKey(),
            new CompletableFuture<>()), now);
  }

  @Test
  void getRegistrationRequests_ok() throws Exception {
    assertThat(getRegistrationRequests()).containsExactly(new RegistrationRequestReadDto(REQUEST_ID, "New App", "7GSB J23W"));
  }

  @Test
  void getRegistrationRequests_noneWaiting_emptyArray() throws Exception {
    registrationDesk.take(REQUEST_ID);

    assertThat(getRegistrationRequests()).isEmpty();
  }

  private List<RegistrationRequestReadDto> getRegistrationRequests() throws Exception {
    MvcResult mvcResult = mockMvc.perform(get(ENDPOINT)).andExpect(status().isOk()).andReturn();
    return objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {});
  }
}
