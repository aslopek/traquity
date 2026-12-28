package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.TraquitySubject.REGISTRATION_REQUEST;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.mockito.Mockito.when;
import static org.springframework.web.socket.CloseStatus.POLICY_VIOLATION;

import java.net.http.WebSocketHandshakeException;
import java.time.Duration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "server.address=127.0.0.1")
@DirtiesContext
class TraquitySocketTest {

  private static final String ALLOWED_ORIGIN = "http://localhost:1234";

  @MockitoBean
  private TokenTimeLimit tokenTimeLimit;

  @LocalServerPort
  private int port;

  @Autowired
  private TraquityChannel traquityChannel;

  @Autowired
  private TraquityToken traquityToken;

  @BeforeEach
  void setUp() {
    when(tokenTimeLimit.get()).thenReturn(Duration.ofMinutes(1));
  }

  @Test
  void firstMessageIsTheToken_accepted() throws Exception {
    try (SocketClient client = new SocketClient(port, ALLOWED_ORIGIN)) {
      client.send(traquityToken.toText());
      assertThat(client.nextMessage()).isEqualTo("{\"subject\":\"ready\"}");

      traquityChannel.send(REGISTRATION_REQUEST);
      assertThat(client.nextMessage()).isEqualTo("{\"subject\":\"registration-request\"}");
    }
  }

  @Test
  void wrongFirstMessage_closedImmediately() throws Exception {
    try (SocketClient client = new SocketClient(port, ALLOWED_ORIGIN)) {
      client.send("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA");

      assertThat(client.closeCode()).isEqualTo(POLICY_VIOLATION.getCode());
      assertThat(client.hasMessages()).isFalse();
    }
  }

  @Test
  void noFirstMessage_closedAfterTimeLimit() throws Exception {
    Duration timeLimit = Duration.ofMillis(500);
    when(tokenTimeLimit.get()).thenReturn(timeLimit);
    long start = System.nanoTime();
    try (SocketClient client = new SocketClient(port, ALLOWED_ORIGIN)) {
      traquityChannel.send(REGISTRATION_REQUEST);

      assertThat(client.closeCode()).isEqualTo(POLICY_VIOLATION.getCode());
      assertThat(Duration.ofNanos(System.nanoTime() - start)).isGreaterThanOrEqualTo(timeLimit);
      assertThat(client.hasMessages()).isFalse();
    }
  }

  @Test
  void messageAfterTheToken_staysOpen() throws Exception {
    try (SocketClient client = new SocketClient(port, ALLOWED_ORIGIN)) {
      client.send(traquityToken.toText());
      client.send("another message");
      assertThat(client.nextMessage()).isEqualTo("{\"subject\":\"ready\"}");

      traquityChannel.send(REGISTRATION_REQUEST);
      assertThat(client.nextMessage()).isEqualTo("{\"subject\":\"registration-request\"}");
      assertThat(client.isClosed()).isFalse();
    }
  }

  @ParameterizedTest
  @NullSource
  @ValueSource(strings = {"http://localhost:1236", "null", "file://"})
  void handshake_otherOrNoOrigin_forbidden(String origin) {
    assertThatExceptionOfType(WebSocketHandshakeException.class)
        .isThrownBy(() -> new SocketClient(port, origin))
        .satisfies(e -> assertThat(e.getResponse().statusCode()).isEqualTo(403));
  }

  @Test
  void handshake_ownOrigin_forbidden() {
    assertThatExceptionOfType(WebSocketHandshakeException.class)
        .isThrownBy(() -> new SocketClient(port, "https://127.0.0.1:" + port))
        .satisfies(e -> assertThat(e.getResponse().statusCode()).isEqualTo(403));
  }
}
