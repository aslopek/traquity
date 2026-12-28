package de.as.traquity.thirdpartyaccess.registration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import de.as.traquity.common.tls.ServerIdentity;
import java.util.Base64;
import java.util.HexFormat;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.FieldSource;

class VerificationCodeTest {

  private static final String FIRST_KEY =
      "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEt1zTre+5xOnIS263hhDy29vOUIIjldxFGE6027CUPQF4FPfZF5yxNdcgNTglcuSK14ckb3UAmi4/dTCsSD9XKg==";
  private static final String SECOND_KEY =
      "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE3PcM9b5Itzv1zE+BpJlgF5yTrC7TrQYT7w0NJZHPPStVB22vSbipz2SHT6MiPjScc5FaK4xzxAoe8HaptKICmA==";
  private static final String THIRD_KEY =
      "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEI6/eyvYunuTam4eo7YKPa7eC1sEVzVyNyiCcO8zLzFDBfUhatGVbvPLNIj0xbCAK3L794QIeTWwASwEVq6CEyg==";

  private static final String FIRST_FINGERPRINT = "0b3602a5619b4ff94df626ba8412a1253b948203b20a280df89a8a68f67f44c2";
  private static final String SECOND_FINGERPRINT = "2dff13d8fdc2193fa6ed7f26935fce7363c245bfb96f62d071b3c37ac594e00d";

  private static final Arguments[] CODES = {
      arguments(FIRST_KEY, FIRST_FINGERPRINT, "P63E 4MFJ"),
      arguments(FIRST_KEY, SECOND_FINGERPRINT, "VH2T IDBK"),
      arguments(SECOND_KEY, FIRST_FINGERPRINT, "YAX7 WDCZ"),
      arguments(SECOND_KEY, SECOND_FINGERPRINT, "SWUL QNQR"),
      arguments(THIRD_KEY, FIRST_FINGERPRINT, "FFH4 GLDG"),
      arguments(THIRD_KEY, SECOND_FINGERPRINT, "OY7X 75G2")
  };

  @ParameterizedTest
  @FieldSource("CODES")
  void of_first40BitsOfTheHashInBase32(String encodedKey, String fingerprint, String expectedCode) {
    ThirdPartyAppKey thirdPartyAppKey = mock(ThirdPartyAppKey.class);
    ServerIdentity serverIdentity = mock(ServerIdentity.class);
    when(thirdPartyAppKey.toEncoded()).thenReturn(Base64.getDecoder().decode(encodedKey));
    when(serverIdentity.toFingerprint()).thenReturn(HexFormat.of().parseHex(fingerprint));

    assertThat(VerificationCode.of(thirdPartyAppKey, serverIdentity)).isEqualTo(expectedCode);
  }
}
