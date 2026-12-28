package de.as.traquity.thirdpartyaccess.session;

import static java.util.stream.Collectors.toMap;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * Keeps the sessions in memory only, at most one per app.
 */
@Service
@RequiredArgsConstructor
class SessionServiceImpl implements SessionService {

  private static final int TOKEN_SIZE_IN_BYTES = 32;
  private static final Duration LIFETIME = Duration.ofHours(8);

  private final Clock clock;
  private final Map<Long, ExpiringSession> sessions = new ConcurrentHashMap<>();

  @Override
  public Session createSession(long thirdPartyAppId) {
    byte[] bytes = new byte[TOKEN_SIZE_IN_BYTES];
    new SecureRandom().nextBytes(bytes);
    String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    Session session = new Session(thirdPartyAppId, token);
    sessions.put(thirdPartyAppId, new ExpiringSession(session, OffsetDateTime.now(clock).plus(LIFETIME)));
    return session;
  }

  @Override
  public Map<Long, OffsetDateTime> getExpirationsByThirdPartyAppId() {
    OffsetDateTime now = OffsetDateTime.now(clock);
    return sessions.values().stream()
        .filter(session -> now.isBefore(session.expiresAt()))
        .collect(toMap(session -> session.session().thirdPartyAppId(), ExpiringSession::expiresAt));
  }

  private record ExpiringSession(Session session, OffsetDateTime expiresAt) {}
}
