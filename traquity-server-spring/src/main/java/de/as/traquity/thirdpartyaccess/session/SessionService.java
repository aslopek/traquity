package de.as.traquity.thirdpartyaccess.session;

import de.as.traquity.common.authorization.Permission;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.Set;

public interface SessionService {

  /**
   * Creates a session for a third-party app, replacing its previous one.
   *
   * @param thirdPartyAppId identifies the third-party app
   * @param permissions     the permissions granted to the third-party app
   * @return the session secret
   */
  Session createSession(long thirdPartyAppId, Set<Permission> permissions);

  /**
   * @return the expirations by third-party app sessions. An app without a session is missing.
   */
  Map<Long, OffsetDateTime> getExpirationsByThirdPartyAppId();
}
