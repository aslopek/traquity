package de.as.traquity.common.config;

import de.as.traquity.common.tls.TlsServerCustomizer;
import java.net.InetAddress;
import org.h2.server.web.JakartaWebServlet;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.tomcat.servlet.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.WebServer;
import org.springframework.boot.web.server.WebServerException;
import org.springframework.boot.web.servlet.ServletRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Serves the web console of the H2 database over HTTPS. {@code architecture/security.md}, ADR-005, has the reasoning.
 */
@Configuration
public class H2Config {

  private static final String ADDRESS = "127.0.0.1";

  @Value("${server.h2.console.enabled:false}")
  private boolean enabled;

  @Value("${server.h2.console.port:0}")
  private int port;

  /**
   * Creates and starts the web server of the console. It is separate from the web server of the API, so none of the API's filters and
   * response headers apply to the console.
   *
   * @param tlsServerCustomizer sets up HTTPS
   * @return the running web server, or null if the console is disabled
   * @throws WebServerException if the web server cannot start, for example because the port is occupied
   */
  @Bean(destroyMethod = "destroy")
  public WebServer h2Console(TlsServerCustomizer tlsServerCustomizer) {
    if (!enabled) {
      return null;
    }
    TomcatServletWebServerFactory factory = new TomcatServletWebServerFactory(port);
    factory.setAddress(InetAddress.ofLiteral(ADDRESS));
    tlsServerCustomizer.customize(factory);
    // Tomcat refuses forms above 2 MB by default, which a pasted SQL script can exceed
    factory.addConnectorCustomizers(connector -> connector.setMaxPostSize(-1));
    WebServer webServer = factory.getWebServer(new ServletRegistrationBean<>(new JakartaWebServlet(), "/*"));
    try {
      webServer.start();
    } catch (WebServerException e) {
      // Spring does not destroy a bean it could not create
      webServer.destroy();
      throw e;
    }
    return webServer;
  }

  /**
   * Returns the address of the console.
   *
   * @return the address, or an empty string if the console is disabled
   */
  @Bean
  public String h2ConsolePath() {
    if (!enabled) {
      return "";
    }
    return String.format("https://%s:%d", ADDRESS, port);
  }
}
