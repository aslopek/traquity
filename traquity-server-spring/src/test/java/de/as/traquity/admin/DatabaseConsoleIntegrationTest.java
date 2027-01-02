package de.as.traquity.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.context.jdbc.Sql.ExecutionPhase.AFTER_TEST_METHOD;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import de.as.traquity.common.authorization.AuthorizedMockMvcConfig;
import java.io.IOException;
import java.net.ConnectException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.util.TestSocketUtils;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = "server.h2.console.enabled=true")
@DirtiesContext
@AutoConfigureMockMvc
@Import(AuthorizedMockMvcConfig.class)
@Sql(scripts = "/truncate.sql", executionPhase = AFTER_TEST_METHOD)
class DatabaseConsoleIntegrationTest {

  private static final String ENDPOINT = "/admin/dev-mode";
  private static final String DEV_MODE = "dev-mode.active";
  private static final int CONSOLE_PORT = TestSocketUtils.findAvailableTcpPort();

  @Autowired
  private ServerConfigurationRepository serverConfigurationRepository;

  @Autowired
  private MockMvc mockMvc;

  @DynamicPropertySource
  static void consolePort(DynamicPropertyRegistry registry) {
    registry.add("server.h2.console.port", () -> CONSOLE_PORT);
  }

  @Test
  void start_devModeOff_connectionRefused() {
    assertThatExceptionOfType(ConnectException.class).isThrownBy(DatabaseConsoleIntegrationTest::connect);
  }

  @Test
  void setDevMode_connectionAcceptedWhileOnAndRefusedOnceOff() throws Exception {
    mockMvc.perform(put(ENDPOINT).content("true").contentType(APPLICATION_JSON)).andExpect(status().isNoContent());
    assertThatCode(DatabaseConsoleIntegrationTest::connect).doesNotThrowAnyException();

    mockMvc.perform(put(ENDPOINT).content("false").contentType(APPLICATION_JSON)).andExpect(status().isNoContent());
    assertThatExceptionOfType(ConnectException.class).isThrownBy(DatabaseConsoleIntegrationTest::connect);
  }

  @Test
  void setDevMode_portOccupied_devModeStaysOff() throws Exception {
    try (ServerSocket _ = new ServerSocket(CONSOLE_PORT, 1, InetAddress.ofLiteral("127.0.0.1"))) {
      mockMvc.perform(put(ENDPOINT).content("true").contentType(APPLICATION_JSON)).andExpect(status().isInternalServerError());
    }

    assertThat(serverConfigurationRepository.findByConfigKey(DEV_MODE)).isEmpty();
  }

  private static void connect() throws IOException {
    new Socket("127.0.0.1", CONSOLE_PORT).close();
  }
}
