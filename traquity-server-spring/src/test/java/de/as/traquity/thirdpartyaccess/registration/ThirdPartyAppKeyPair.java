package de.as.traquity.thirdpartyaccess.registration;

import static java.nio.charset.StandardCharsets.UTF_8;

import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.Signature;
import java.security.spec.PKCS8EncodedKeySpec;
import java.util.Base64;
import lombok.experimental.UtilityClass;

@UtilityClass
class ThirdPartyAppKeyPair {

  private static final String PRIVATE_KEY =
      "MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQg+Nbe9n0/zs0ZKTVCTUgVB5LRo07ulDqL79eiXfmSuKOhRANCAAT4mqPiib6z"
          + "COZt2yOx9i6w/UWWJVfHGm3u3TXr989pPZ3xqp0emNxQfivjNKGCwUy9Fvkpcg8DfBmWYoiCxnDQ";

  static byte[] publicKey() {
    return Base64.getDecoder().decode(
        "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE+Jqj4om+swjmbdsjsfYusP1FliVXxxpt7t016/fPaT2d8aqdHpjcUH4r4zShgsFMvRb5KXIPA3wZlmKIgsZw0A==");
  }

  static byte[] sign(String label, byte[] challenge, byte[] fingerprint) throws GeneralSecurityException {
    Signature signature = Signature.getInstance("SHA256withECDSA");
    signature.initSign(KeyFactory.getInstance("EC").generatePrivate(new PKCS8EncodedKeySpec(Base64.getDecoder().decode(PRIVATE_KEY))));
    signature.update(label.getBytes(UTF_8));
    signature.update(challenge);
    signature.update(fingerprint);
    return signature.sign();
  }
}
