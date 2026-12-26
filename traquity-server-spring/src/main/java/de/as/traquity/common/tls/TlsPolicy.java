package de.as.traquity.common.tls;

import java.util.Arrays;
import javax.net.ssl.SSLParameters;
import lombok.experimental.UtilityClass;

/**
 * The only protocol version, key exchange and cipher suite the backend accepts. {@code architecture/security.md}, ADR-006, has the
 * reasoning.
 */
@UtilityClass
class TlsPolicy {

  static final String PROTOCOL = "TLSv1.3";
  static final String KEY_EXCHANGE = "X25519MLKEM768";
  static final String CIPHER_SUITE = "TLS_AES_256_GCM_SHA384";

  /**
   * Fails unless the runtime supports {@link #KEY_EXCHANGE}. A server on a runtime without it starts all the same, and then refuses every
   * connection.
   *
   * @param supported the TLS parameters the runtime supports
   * @throws IllegalStateException if the key exchange is not among them
   */
  void requireKeyExchange(SSLParameters supported) {
    String[] namedGroups = supported.getNamedGroups();
    if (namedGroups == null || !Arrays.asList(namedGroups).contains(KEY_EXCHANGE)) {
      throw new IllegalStateException("Java " + Runtime.version() + " does not support the TLS key exchange " + KEY_EXCHANGE
          + ". TraQuity needs Java 25.0.5 or a later update of Java 25.");
    }
  }
}
