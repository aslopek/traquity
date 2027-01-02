package de.as.traquity.common.authorization;

import de.as.traquity.common.error.UnauthorizedException;

public interface ThirdPartyAppAuthenticator {

  /**
   * Identifies a third-party app from a token.
   *
   * @param token the token to look up
   * @return the app with its current permissions
   * @throws UnauthorizedException if the token is unknown or expired
   */
  AuthenticatedThirdPartyApp authenticate(String token) throws UnauthorizedException;
}
