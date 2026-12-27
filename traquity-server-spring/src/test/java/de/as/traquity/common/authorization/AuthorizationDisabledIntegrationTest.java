package de.as.traquity.common.authorization;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpHeaders.AUTHORIZATION;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;

@ExtendWith(OutputCaptureExtension.class) // registered before the Spring extension, so it captures the start of the application, too
@SpringBootTest(properties = "traquity.security.authorization.enabled=false")
@DirtiesContext
@AutoConfigureMockMvc
class AuthorizationDisabledIntegrationTest {

  private static final String PID = String.valueOf(ProcessHandle.current().pid());

  @Autowired
  private MockMvc mockMvc;

  @Test
  void request_noToken_served() throws Exception {
    mockMvc.perform(get("/admin/pid")).andExpect(status().isOk()).andExpect(content().string(PID));
  }

  @Test
  void request_unknownToken_served() throws Exception {
    mockMvc.perform(get("/admin/pid").header(AUTHORIZATION, "Bearer unknown")).andExpect(status().isOk()).andExpect(content().string(PID));
  }

  @Test
  void start_noTokenHandedOver(CapturedOutput output) {
    assertThat(output.getOut())
        .contains("TRAQUITY HANDOVER application/pem-certificate-chain")
        .doesNotContain("TRAQUITY HANDOVER application/vnd.traquity.token");
  }
}
