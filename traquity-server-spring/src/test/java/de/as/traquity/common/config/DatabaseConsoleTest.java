package de.as.traquity.common.config;

import static java.util.stream.Collectors.toSet;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.awaitility.Awaitility.await;
import static org.mockito.Mockito.mock;

import de.as.traquity.common.tls.TlsServerCustomizer;
import java.io.IOException;
import java.net.ConnectException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.time.Duration;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.web.server.WebServerException;
import org.springframework.test.util.TestSocketUtils;

class DatabaseConsoleTest {

  private int port;
  private DatabaseConsole subject;

  @BeforeEach
  void beforeEach() {
    port = TestSocketUtils.findAvailableTcpPort();
    subject = new DatabaseConsole(mock(TlsServerCustomizer.class), true, port);
  }

  @AfterEach
  void afterEach() {
    subject.stop();
  }

  @Test
  void start_connectionsAccepted() {
    subject.start();

    assertThatCode(this::connect).doesNotThrowAnyException();
  }

  @Test
  void start_alreadyListening_connectionsAccepted() {
    subject.start();
    subject.start();

    assertThatCode(this::connect).doesNotThrowAnyException();
  }

  @Test
  void start_afterStop_connectionsAccepted() {
    subject.start();
    subject.stop();
    subject.start();

    assertThatCode(this::connect).doesNotThrowAnyException();
  }

  @Test
  void start_notEnabled_connectionsRefused() {
    subject = new DatabaseConsole(mock(TlsServerCustomizer.class), false, port);

    subject.start();

    assertThatExceptionOfType(ConnectException.class).isThrownBy(this::connect);
  }

  @Test
  void start_portOccupied_noThreadKeepsTheProcessRunning() throws IOException {
    Set<Thread> threadsBefore = threadsKeepingTheProcessRunning();

    try (ServerSocket _ = new ServerSocket(port, 1, InetAddress.ofLiteral("127.0.0.1"))) {
      assertThatExceptionOfType(WebServerException.class).isThrownBy(() -> subject.start());
    }

    // polls in the thread of the test, because the thread Awaitility polls in by default would be found, too
    await().pollInSameThread().atMost(Duration.ofSeconds(5))
        .untilAsserted(() -> assertThat(threadsKeepingTheProcessRunning()).isSubsetOf(threadsBefore));
  }

  @Test
  void stop_connectionsRefused() {
    subject.start();

    subject.stop();

    assertThatExceptionOfType(ConnectException.class).isThrownBy(this::connect);
  }

  private void connect() throws IOException {
    new Socket("127.0.0.1", port).close();
  }

  private static Set<Thread> threadsKeepingTheProcessRunning() {
    return Thread.getAllStackTraces().keySet().stream().filter(thread -> !thread.isDaemon()).collect(toSet());
  }
}
