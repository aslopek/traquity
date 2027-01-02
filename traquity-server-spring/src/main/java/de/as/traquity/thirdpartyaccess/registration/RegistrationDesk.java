package de.as.traquity.thirdpartyaccess.registration;

import java.time.OffsetDateTime;
import java.util.Optional;
import org.springframework.stereotype.Component;

/**
 * Keeps in memory when the registration window closes and the one registration request that waits for a decision.
 */
@Component
class RegistrationDesk {

  /** {@code null} while the registration window is closed */
  private OffsetDateTime closesAt;
  private RegistrationDeskEntry waiting;

  /**
   * @param closesAt when the registration window closes on its own
   */
  synchronized void openRegistrationWindow(OffsetDateTime closesAt) {
    this.closesAt = closesAt;
  }

  synchronized void closeRegistrationWindow() {
    closesAt = null;
  }

  /**
   * Returns whether a registration request can be admitted.
   *
   * @param now the current time
   * @return {@code true} if and only if the registration window is open and no registration request waits
   */
  synchronized boolean isOpen(OffsetDateTime now) {
    return waiting == null && closesAt != null && now.isBefore(closesAt);
  }

  /**
   * Lets a registration request wait for a decision and closes the registration window. Does nothing if it cannot be admitted.
   *
   * @param entry the registration request to admit
   * @param now   the current time
   * @return whether the registration request waits
   */
  synchronized boolean admit(RegistrationDeskEntry entry, OffsetDateTime now) {
    if (!isOpen(now)) {
      return false;
    }
    closeRegistrationWindow();
    waiting = entry;
    return true;
  }

  /**
   * @return the waiting registration request, or empty if none waits
   */
  synchronized Optional<RegistrationDeskEntry> findWaiting() {
    return Optional.ofNullable(waiting);
  }

  /**
   * Ends the wait of a registration request. Only one caller ever receives it.
   *
   * @param requestId identifies the registration request
   * @return the registration request, or empty if it does not wait
   */
  synchronized Optional<RegistrationDeskEntry> take(long requestId) {
    if (waiting == null || waiting.request().id() != requestId) {
      return Optional.empty();
    }
    RegistrationDeskEntry taken = waiting;
    waiting = null;
    return Optional.of(taken);
  }
}
