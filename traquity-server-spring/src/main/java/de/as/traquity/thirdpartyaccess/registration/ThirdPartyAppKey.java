package de.as.traquity.thirdpartyaccess.registration;

import static lombok.AccessLevel.PRIVATE;

import de.as.traquity.common.error.BadRequestException;
import java.security.AlgorithmParameters;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.Signature;
import java.security.SignatureException;
import java.security.interfaces.ECPublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPublicKeySpec;
import java.security.spec.InvalidKeySpecException;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import lombok.RequiredArgsConstructor;

/**
 * The public key of a third-party app: an ECDSA key on the curve P-256.
 */
@RequiredArgsConstructor(access = PRIVATE)
final class ThirdPartyAppKey {

  private static final String ALGORITHM = "EC";
  private static final ECParameterSpec P_256 = curveParameters("secp256r1");

  private final ECPublicKey publicKey;

  /**
   * Decodes a public key. Every key has exactly one accepted encoding.
   *
   * @param encoded the key's SubjectPublicKeyInfo encoding in DER, its point uncompressed
   * @return the key
   * @throws BadRequestException if the bytes are anything else than that encoding of a key on the curve P-256
   */
  static ThirdPartyAppKey decode(byte[] encoded) throws BadRequestException {
    try {
      KeyFactory keyFactory = KeyFactory.getInstance(ALGORITHM);
      ECPublicKey publicKey = (ECPublicKey) keyFactory.generatePublic(new X509EncodedKeySpec(encoded));

      if (!publicKey.getParams().getCurve().equals(P_256.getCurve())) {
        throw new BadRequestException();
      }

      byte[] expectedEncoding = keyFactory.generatePublic(new ECPublicKeySpec(publicKey.getW(), P_256)).getEncoded();
      if (!Arrays.equals(encoded, expectedEncoding)) {
        throw new BadRequestException();
      }

      return new ThirdPartyAppKey(publicKey);
    } catch (InvalidKeySpecException e) {
      throw new BadRequestException();
    } catch (GeneralSecurityException e) {
      throw new IllegalStateException("This Java runtime cannot decode the public key of third-party apps", e);
    }
  }

  /**
   * Encodes the key.
   *
   * @return the key's SubjectPublicKeyInfo encoding in DER, its point uncompressed
   */
  byte[] toEncoded() {
    return publicKey.getEncoded();
  }

  /**
   * Returns whether a signature was made with the private key belonging to this public key.
   *
   * @param signature the ECDSA signature with SHA-256 in DER
   * @param parts     the signed bytes, joined in the given order
   * @return whether the signature is well-formed and holds
   */
  boolean hasSigned(byte[] signature, byte[]... parts) {
    try {
      Signature verifier = Signature.getInstance("SHA256withECDSA");
      verifier.initVerify(publicKey);

      for (byte[] part : parts) {
        verifier.update(part);
      }

      return verifier.verify(signature);
    } catch (SignatureException e) {
      return false;
    } catch (GeneralSecurityException e) {
      throw new IllegalStateException("This Java runtime cannot verify the signature of an app", e);
    }
  }

  private static ECParameterSpec curveParameters(String curve) {
    try {
      AlgorithmParameters parameters = AlgorithmParameters.getInstance(ALGORITHM);
      parameters.init(new ECGenParameterSpec(curve));
      return parameters.getParameterSpec(ECParameterSpec.class);
    } catch (GeneralSecurityException e) {
      throw new IllegalStateException("This Java runtime does not know the curve " + curve, e);
    }
  }
}
