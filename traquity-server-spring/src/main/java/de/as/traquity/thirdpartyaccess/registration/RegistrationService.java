package de.as.traquity.thirdpartyaccess.registration;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.ConflictException;
import de.as.traquity.common.error.ForbiddenException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.common.error.UnauthorizedException;
import de.as.traquity.thirdpartyaccess.session.Session;
import java.util.List;

/**
 * Registers the third-party apps whose registration requests were accepted. See {@code architecture/security.md, ADR-010}.
 */
public interface RegistrationService {

  /**
   * Opens the registration window for a limited time. If it is already open, the time starts over.
   *
   * @return the registration window
   */
  RegistrationWindow openRegistrationWindow();

  /**
   * Closes the registration window. Does nothing if it is not open.
   */
  void closeRegistrationWindow();

  /**
   * Takes the registration request of an app and waits for the user's decision. A request that passes every check closes the registration
   * window.
   *
   * @param registrationRequest the third-party app's request to be registered
   * @return the {@link Session} of the registered app
   * @throws ForbiddenException    if the registration window is closed, another request is waiting, or the request was rejected
   * @throws BadRequestException   if the name contains forbidden characters or the public key is not an encoded P-256 key
   * @throws UnauthorizedException if the proof does not hold, or its challenge is unknown, expired or already used
   * @throws ConflictException     if a third-party app is already registered with the name or the public key
   */
  Session register(RegistrationRequest registrationRequest)
      throws ForbiddenException, BadRequestException, UnauthorizedException, ConflictException;

  /**
   * Returns the requests waiting for a decision.
   *
   * @return the requests, or an empty list if none are waiting
   */
  List<WaitingRegistrationRequest> getRegistrationRequests();

  /**
   * Decides on a waiting request, which ends its wait.
   *
   * @param requestId identifies the request
   * @param decision  the user's decision
   * @throws BadRequestException if the request is accepted with permissions that cannot be granted
   * @throws NotFoundException   if no such request is waiting
   */
  void decide(long requestId, RegistrationRequestDecision decision) throws BadRequestException, NotFoundException;
}
