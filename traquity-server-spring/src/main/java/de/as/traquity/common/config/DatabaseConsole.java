package de.as.traquity.common.config;

import de.as.traquity.common.tls.TlsServerCustomizer;
import jakarta.annotation.PreDestroy;
import java.net.InetAddress;
import org.h2.server.web.JakartaWebServlet;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.tomcat.servlet.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServer;
import org.springframework.boot.web.server.WebServerException;
import org.springframework.boot.web.servlet.ServletRegistrationBean;
import org.springframework.stereotype.Component;

/**
 * The web console of the H2 database, served over HTTPS. Its web server is separate from the web server of the API, so none of the API's
 * filters and response headers apply to the console. See {@code architecture/security.md}, ADR-005.
 */
@Component
public class DatabaseConsole {

  private static final String ADDRESS = "127.0.0.1";

  private final TlsServerCustomizer tlsServerCustomizer;
  private final boolean enabled;
  private final int port;

  /** null while the console does not listen */
  private WebServer webServer;

  /**
   * @param tlsServerCustomizer sets up HTTPS
   * @param enabled             whether the console is available at all
   * @param port                the port to listen on
   */
  public DatabaseConsole(TlsServerCustomizer tlsServerCustomizer, @Value("${server.h2.console.enabled:false}") boolean enabled,
      @Value("${server.h2.console.port:0}") int port) {
    this.tlsServerCustomizer = tlsServerCustomizer;
    this.enabled = enabled;
    this.port = port;
  }

  /**
   * Starts listening. Does nothing if the console already listens or is not enabled.
   *
   * @throws WebServerException if the web server cannot start, for example because the port is occupied
   */
  public synchronized void start() throws WebServerException {
    if (!enabled || webServer != null) {
      return;
    }
    WebServer created = createWebServer();
    try {
      created.start();
    } catch (WebServerException e) {
      created.destroy();
      throw e;
    }
    webServer = created;
  }

  /**
   * Stops listening and ends the sessions of everyone logged in. Does nothing if the console does not listen.
   */
  @PreDestroy
  public synchronized void stop() {
    if (webServer == null) {
      return;
    }
    webServer.destroy();
    webServer = null;
  }

  /**
   * Returns the address of the console, whether it listens or not.
   *
   * @return the address, or an empty string if the console is not enabled
   */
  public String getAddress() {
    if (!enabled) {
      return "";
    }
    return String.format("https://%s:%d", ADDRESS, port);
  }

  private WebServer createWebServer() {
    TomcatServletWebServerFactory factory = new TomcatServletWebServerFactory(port);
    factory.setAddress(InetAddress.ofLiteral(ADDRESS));
    tlsServerCustomizer.customize(factory);
    // Tomcat refuses forms above 2 MB by default, which a pasted SQL script can exceed
    factory.addConnectorCustomizers(connector -> connector.setMaxPostSize(-1));
    return factory.getWebServer(new ServletRegistrationBean<>(new JakartaWebServlet(), "/*"));
  }
}
