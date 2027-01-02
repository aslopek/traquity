package de.as.traquity.common.authorization;

import java.time.Duration;
import org.springframework.context.annotation.Configuration;

/**
 * The time limit for sending the {@link TraquityToken} over a new socket connection. It is a fixed constant so that no environment can
 * override it.
 */
@Configuration
class TokenTimeLimit {

  private static final Duration TIME_LIMIT = Duration.ofSeconds(5);

  /**
   * @return how long a new connection stays open without the token
   */
  Duration get() {
    return TIME_LIMIT;
  }
}
