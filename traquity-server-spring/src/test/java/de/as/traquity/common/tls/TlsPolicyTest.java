package de.as.traquity.common.tls;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import javax.net.ssl.SSLParameters;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class TlsPolicyTest {

  private SSLParameters supported;

  @BeforeEach
  void beforeEach() {
    supported = new SSLParameters();
    supported.setNamedGroups(new String[]{"x25519", "X25519MLKEM768"});
  }

  @Test
  void requireKeyExchange_ok() {
    assertThatCode(() -> TlsPolicy.requireKeyExchange(supported)).doesNotThrowAnyException();
  }

  @Test
  void requireKeyExchange_classicalOnly_throws() {
    supported.setNamedGroups(new String[]{"x25519", "secp256r1"});

    assertThatExceptionOfType(IllegalStateException.class).isThrownBy(() -> TlsPolicy.requireKeyExchange(supported));
  }

  @Test
  void requireKeyExchange_unknownNamedGroups_throws() {
    supported.setNamedGroups(null);

    assertThatExceptionOfType(IllegalStateException.class).isThrownBy(() -> TlsPolicy.requireKeyExchange(supported));
  }
}
