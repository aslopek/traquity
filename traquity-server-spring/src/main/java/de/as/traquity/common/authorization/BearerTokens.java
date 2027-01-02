package de.as.traquity.common.authorization;

import static java.nio.charset.StandardCharsets.UTF_8;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import lombok.experimental.UtilityClass;

@UtilityClass
public class BearerTokens {

  private static final int SIZE_IN_BYTES = 32;

  /**
   * @return 256 random bits, encoded as unpadded base64url
   */
  public static String create() {
    byte[] bytes = new byte[SIZE_IN_BYTES];
    new SecureRandom().nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  /**
   * Compares a text with a token. The time it takes does not depend on how much of the token the text gets right.
   *
   * @param text  the text to compare
   * @param token the token
   * @return whether the text is the token
   */
  public static boolean matches(String text, String token) {
    return MessageDigest.isEqual(text.getBytes(UTF_8), token.getBytes(UTF_8));
  }
}
