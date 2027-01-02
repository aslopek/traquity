package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.TraquitySubject.REGISTRATION_REQUEST;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import java.net.http.WebSocketHandshakeException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "server.address=127.0.0.1",
    "traquity.security.authorization.enabled=false"
})
@DirtiesContext
class TraquitySocketWithoutTokenTest {

  @LocalServerPort
  private int port;

  @Autowired
  private TraquityChannel traquityChannel;

  @Test
  void noFirstMessage_accepted() throws Exception {
    try (SocketClient client = new SocketClient(port, "http://localhost:1234")) {
      assertThat(client.nextMessage()).isEqualTo("{\"subject\":\"ready\"}");

      traquityChannel.send(REGISTRATION_REQUEST);
      assertThat(client.nextMessage()).isEqualTo("{\"subject\":\"registration-request\"}");
    }
  }

  @Test
  void handshake_noOrigin_forbidden() {
    assertThatExceptionOfType(WebSocketHandshakeException.class)
        .isThrownBy(() -> new SocketClient(port, null))
        .satisfies(e -> assertThat(e.getResponse().statusCode()).isEqualTo(403));
  }
}
