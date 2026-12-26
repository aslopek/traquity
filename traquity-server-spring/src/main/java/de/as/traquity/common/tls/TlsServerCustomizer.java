package de.as.traquity.common.tls;

import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.apache.catalina.connector.Connector;
import org.apache.tomcat.util.net.SSLHostConfig;
import org.springframework.boot.ssl.DefaultSslBundleRegistry;
import org.springframework.boot.ssl.SslBundle;
import org.springframework.boot.ssl.SslBundleKey;
import org.springframework.boot.ssl.SslOptions;
import org.springframework.boot.ssl.SslStoreBundle;
import org.springframework.boot.tomcat.servlet.TomcatServletWebServerFactory;
import org.springframework.boot.web.server.Ssl;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Makes the web server serve HTTPS only, with the {@link ServerIdentity} of this run and the {@link TlsPolicy}.
 */
@Component
@Order(Ordered.LOWEST_PRECEDENCE) // after the customizer that applies server.ssl.*, so no property or environment variable switches TLS off
@RequiredArgsConstructor
class TlsServerCustomizer implements WebServerFactoryCustomizer<TomcatServletWebServerFactory> {

  private static final String BUNDLE_NAME = "traquity";

  private final ServerIdentity identity;

  @Override
  public void customize(TomcatServletWebServerFactory factory) {
    factory.setSslBundles(new DefaultSslBundleRegistry(BUNDLE_NAME, createBundle()));
    factory.setSsl(Ssl.forBundle(BUNDLE_NAME));
    factory.addConnectorCustomizers(TlsServerCustomizer::restrictKeyExchange);
  }

  private SslBundle createBundle() {
    String password = UUID.randomUUID().toString();
    return SslBundle.of(
        SslStoreBundle.of(identity.toKeyStore(password), password, null),
        SslBundleKey.of(password, ServerIdentity.KEY_ALIAS),
        SslOptions.of(new String[]{TlsPolicy.CIPHER_SUITE}, new String[]{TlsPolicy.PROTOCOL})
    );
  }

  // SslOptions has no key exchange, and the system property for it would restrict the connections to third parties as well
  private static void restrictKeyExchange(Connector connector) {
    for (SSLHostConfig hostConfig : connector.findSslHostConfigs()) {
      hostConfig.setGroups(TlsPolicy.KEY_EXCHANGE);
    }
  }
}
