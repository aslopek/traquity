package de.as.traquity.thirdpartyaccess.session;

import java.time.OffsetDateTime;
import java.util.Map;

public interface SessionService {

  /**
   * Creates a session for a third-party app, replacing its previous one.
   *
   * @param thirdPartyAppId identifies the app
   * @return the session secret
   */
  Session createSession(long thirdPartyAppId);

  /**
   * @return the expirations by third-party app sessions. An app without a session is missing.
   */
  Map<Long, OffsetDateTime> getExpirationsByThirdPartyAppId();
}
