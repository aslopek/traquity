package de.as.traquity.thirdpartyaccess.registration;

import java.time.Duration;
import org.springframework.context.annotation.Configuration;

/**
 * The time limits of registration. They are fixed constants so that no environment can override them.
 */
@Configuration
class RegistrationTimeLimits {

  private static final Duration OPEN = Duration.ofMinutes(2);
  private static final Duration DECISION = Duration.ofMinutes(2);

  /**
   * @return how long the registration window stays open before closing automatically
   */
  Duration open() {
    return OPEN;
  }

  /**
   * @return how long a registration request waits for a decision
   */
  Duration decision() {
    return DECISION;
  }
}
