package de.as.traquity.common.config;

import static java.util.stream.Collectors.toSet;
import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.Mockito.mock;

import de.as.traquity.common.tls.TlsServerCustomizer;
import java.io.IOException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.time.Duration;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

class H2ConfigTest {

  @Test
  void start_portOccupied_noThreadKeepsTheProcessRunning() throws IOException {
    Set<Thread> threadsBefore = threadsKeepingTheProcessRunning();

    try (ServerSocket occupied = new ServerSocket(0, 1, InetAddress.ofLiteral("127.0.0.1"))) {
      new ApplicationContextRunner()
          .withUserConfiguration(H2Config.class)
          .withBean(TlsServerCustomizer.class, () -> mock(TlsServerCustomizer.class))
          .withPropertyValues("server.h2.console.enabled=true", "server.h2.console.port=" + occupied.getLocalPort())
          .run(context -> assertThat(context).hasFailed());
    }

    // polls in the thread of the test, because the thread Awaitility polls in by default would be found, too
    await().pollInSameThread().atMost(Duration.ofSeconds(5))
        .untilAsserted(() -> assertThat(threadsKeepingTheProcessRunning()).isSubsetOf(threadsBefore));
  }

  private static Set<Thread> threadsKeepingTheProcessRunning() {
    return Thread.getAllStackTraces().keySet().stream().filter(thread -> !thread.isDaemon()).collect(toSet());
  }
}
