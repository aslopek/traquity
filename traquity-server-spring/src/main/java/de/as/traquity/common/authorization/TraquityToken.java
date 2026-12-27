package de.as.traquity.common.authorization;

import static java.nio.charset.StandardCharsets.UTF_8;
import static lombok.AccessLevel.PRIVATE;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import lombok.RequiredArgsConstructor;

/**
 * TraQuity's own token: 256 random bits, kept in memory only. {@link #toString()} does not reveal it.
 */
@RequiredArgsConstructor(access = PRIVATE)
final class TraquityToken {

  private static final int SIZE_IN_BYTES = 32;

  private final String value;

  /**
   * @return the token
   */
  static TraquityToken create() {
    byte[] bytes = new byte[SIZE_IN_BYTES];
    new SecureRandom().nextBytes(bytes);
    return new TraquityToken(Base64.getUrlEncoder().withoutPadding().encodeToString(bytes));
  }

  /**
   * @return the token's bits, encoded as unpadded base64url
   */
  String toText() {
    return value;
  }

  /**
   * Compares a text with this token. The time it takes does not depend on how much of the token the text gets right.
   *
   * @param text the text to compare
   * @return whether the text is this token
   */
  boolean matches(String text) {
    return MessageDigest.isEqual(text.getBytes(UTF_8), value.getBytes(UTF_8));
  }
}
