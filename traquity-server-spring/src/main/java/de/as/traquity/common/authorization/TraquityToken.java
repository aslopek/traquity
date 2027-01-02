package de.as.traquity.common.authorization;

import static lombok.AccessLevel.PRIVATE;

import lombok.RequiredArgsConstructor;

/**
 * TraQuity's own token: 256 random bits, kept in memory only. {@link #toString()} does not reveal it.
 */
@RequiredArgsConstructor(access = PRIVATE)
final class TraquityToken {

  private final String value;

  /**
   * @return the token
   */
  static TraquityToken create() {
    return new TraquityToken(BearerTokens.create());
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
    return BearerTokens.matches(text, value);
  }
}
