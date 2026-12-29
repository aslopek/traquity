package de.as.traquity.thirdpartyaccess.session;

import static java.util.stream.Collectors.toMap;

import de.as.traquity.common.authorization.AuthenticatedThirdPartyApp;
import de.as.traquity.common.authorization.BearerTokens;
import de.as.traquity.common.authorization.Permission;
import de.as.traquity.common.authorization.ThirdPartyAppAuthenticator;
import de.as.traquity.common.error.UnauthorizedException;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class SessionServiceImpl implements SessionService, ThirdPartyAppAuthenticator {

  private static final Duration LIFETIME = Duration.ofHours(8);

  private final Clock clock;
  private final Map<Long, ExpiringSession> sessions = new ConcurrentHashMap<>();

  @Override
  public Session createSession(long thirdPartyAppId, Set<Permission> permissions) {
    Session session = new Session(thirdPartyAppId, BearerTokens.create());
    sessions.put(thirdPartyAppId, new ExpiringSession(session, permissions, OffsetDateTime.now(clock).plus(LIFETIME)));
    return session;
  }

  @Override
  public Map<Long, OffsetDateTime> getExpirationsByThirdPartyAppId() {
    return streamActiveSessions().collect(toMap(session -> session.session().thirdPartyAppId(), ExpiringSession::expiresAt));
  }

  @Override
  public AuthenticatedThirdPartyApp authenticate(String token) throws UnauthorizedException {
    return streamActiveSessions()
        .filter(session -> BearerTokens.matches(token, session.session().token()))
        .findFirst()
        .map(session -> new AuthenticatedThirdPartyApp(session.session().thirdPartyAppId(), session.permissions()))
        .orElseThrow(UnauthorizedException::new);
  }

  private Stream<ExpiringSession> streamActiveSessions() {
    OffsetDateTime now = OffsetDateTime.now(clock);
    return sessions.values().stream().filter(session -> now.isBefore(session.expiresAt()));
  }

  private record ExpiringSession(Session session, Set<Permission> permissions, OffsetDateTime expiresAt) {}
}
