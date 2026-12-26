package de.as.traquity.common.tls;

import de.as.traquity.common.startup.StdoutChannel;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLParameters;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.http.MediaType;

/**
 * Creates the {@link ServerIdentity} of this run, hands its certificate over on standard output and registers the identity as a bean. Runs
 * before the context creates any bean, so the handover precedes everything read from the database or from a third party.
 */
public class ServerIdentityInitializer implements ApplicationContextInitializer<ConfigurableApplicationContext> {

  private static final MediaType CERTIFICATE_TYPE = new MediaType("application", "pem-certificate-chain");
  private static final String BEAN_NAME = "serverIdentity";

  @Override
  public void initialize(ConfigurableApplicationContext context) {
    TlsPolicy.requireKeyExchange(supportedParameters());
    ServerIdentity identity = ServerIdentity.create(Instant.now());
    new StdoutChannel(System.out).handOver(CERTIFICATE_TYPE, identity.toPem());
    context.getBeanFactory().registerSingleton(BEAN_NAME, identity);
  }

  private static SSLParameters supportedParameters() {
    try {
      return SSLContext.getDefault().getSupportedSSLParameters();
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException("This Java runtime provides no TLS", e);
    }
  }
}
