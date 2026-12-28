package de.as.traquity.thirdpartyaccess.registration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import integration.IntegrationTest;
import java.time.OffsetDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Breaks the rule never to arrange through a service: only {@link RegistrationDesk} knows the registration window, so its
 * {@link RegistrationDesk#openRegistrationWindow(OffsetDateTime)} and {@link RegistrationDesk#closeRegistrationWindow()} have to be used
 * for arranging the tests.
 *
 * <p>Breaks the rule that nothing under test witnesses itself: only {@link RegistrationDesk} knows the registration window, so using its
 * {@link RegistrationDesk#isOpen(OffsetDateTime)} is the only way to make an assertion on it.
 */
@IntegrationTest
class DeleteRegistrationWindowTest {

  private static final String ENDPOINT = "/third-party-access/registration-window";

  @Autowired
  private MockMvc mockMvc;

  @Autowired
  private RegistrationDesk registrationDesk;

  @BeforeEach
  void beforeEach() {
    registrationDesk.openRegistrationWindow(OffsetDateTime.now().plusMinutes(1));
  }

  @Test
  void deleteRegistrationWindow_closed() throws Exception {
    runPositiveTestCase();
  }

  @Test
  void deleteRegistrationWindow_notOpen_staysClosed() throws Exception {
    registrationDesk.closeRegistrationWindow();
    runPositiveTestCase();
  }

  private void runPositiveTestCase() throws Exception {
    mockMvc.perform(delete(ENDPOINT)).andExpect(status().isNoContent());

    assertThat(registrationDesk.isOpen(OffsetDateTime.now())).isFalse();
  }
}
