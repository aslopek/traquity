package de.as.traquity.common.authorization;

import lombok.experimental.UtilityClass;
import org.springframework.core.env.Environment;

/**
 * The switch {@code traquity.security.authorization.enabled}, which decides whether requests need a token.
 */
@UtilityClass
class AuthorizationSwitch {

  private final String PROPERTY = "traquity.security.authorization.enabled";
  private final String OFF = "false";

  /**
   * Returns whether requests need a token.
   *
   * @param environment holds the value of the switch
   * @return false if the value is exactly {@code false}, true for any other value and if none is set
   */
  boolean isOn(Environment environment) {
    return !OFF.equals(environment.getProperty(PROPERTY));
  }
}
