package de.as.traquity.thirdpartyaccess.challenge;

import de.as.traquity.common.error.UnauthorizedException;
import java.nio.ByteBuffer;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * Keeps up to 5 unused challenges in memory only. Creating another one drops the oldest.
 */
@Service
@RequiredArgsConstructor
class ChallengeServiceImpl implements ChallengeService {

  private static final int SIZE_IN_BYTES = 32;
  private static final Duration LIFETIME = Duration.ofMinutes(1);
  // Kept low to save memory. In theory, this eases DoS attacks. Requesting many challenges drops those of other apps before they are used.
  private static final int LIMIT = 5;

  private final Clock clock;
  private final Map<ByteBuffer, OffsetDateTime> expirations = Collections.synchronizedMap(new LinkedHashMap<>() {

    @Override
    protected boolean removeEldestEntry(Map.Entry<ByteBuffer, OffsetDateTime> eldest) {
      return size() > LIMIT;
    }
  });

  @Override
  public Challenge createChallenge() {
    byte[] value = new byte[SIZE_IN_BYTES];
    new SecureRandom().nextBytes(value);
    expirations.put(ByteBuffer.wrap(value.clone()), OffsetDateTime.now(clock).plus(LIFETIME));
    return new Challenge(value);
  }

  @Override
  public void redeemChallenge(Challenge challenge) throws UnauthorizedException {
    OffsetDateTime expiresAt = expirations.remove(ByteBuffer.wrap(challenge.value()));
    if (expiresAt == null || !OffsetDateTime.now(clock).isBefore(expiresAt)) {
      throw new UnauthorizedException();
    }
  }
}
