package de.as.traquity.common.authorization;

import de.as.traquity.common.startup.StdoutChannel;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.http.MediaType;

/**
 * Creates the {@link TraquityToken}, hands it over on standard output and registers it as a bean. Runs before the context creates any bean,
 * so the handover precedes everything read from the database or from a third party. Does nothing while {@link AuthorizationSwitch} is off.
 */
public class TraquityTokenInitializer implements ApplicationContextInitializer<ConfigurableApplicationContext> {

  private static final MediaType TOKEN_TYPE = new MediaType("application", "vnd.traquity.token");
  private static final String BEAN_NAME = "traquityToken";

  @Override
  public void initialize(ConfigurableApplicationContext context) {
    if (!AuthorizationSwitch.isOn(context.getEnvironment())) {
      return;
    }
    TraquityToken token = TraquityToken.create();
    new StdoutChannel(System.out).handOver(TOKEN_TYPE, token.toText());
    context.getBeanFactory().registerSingleton(BEAN_NAME, token);
  }
}
