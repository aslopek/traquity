package de.as.traquity.common.tls;

import static java.nio.charset.StandardCharsets.US_ASCII;
import static lombok.AccessLevel.PACKAGE;
import static lombok.AccessLevel.PRIVATE;
import static org.bouncycastle.asn1.x509.Extension.basicConstraints;
import static org.bouncycastle.asn1.x509.Extension.extendedKeyUsage;
import static org.bouncycastle.asn1.x509.Extension.keyUsage;
import static org.bouncycastle.asn1.x509.Extension.subjectAlternativeName;
import static org.bouncycastle.asn1.x509.GeneralName.iPAddress;
import static org.bouncycastle.asn1.x509.KeyPurposeId.id_kp_serverAuth;
import static org.bouncycastle.jce.X509KeyUsage.digitalSignature;

import java.io.IOException;
import java.math.BigInteger;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.SecureRandom;
import java.security.cert.Certificate;
import java.security.cert.CertificateEncodingException;
import java.security.cert.X509Certificate;
import java.security.spec.ECGenParameterSpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.bouncycastle.asn1.x500.X500Name;
import org.bouncycastle.asn1.x509.BasicConstraints;
import org.bouncycastle.asn1.x509.ExtendedKeyUsage;
import org.bouncycastle.asn1.x509.Extension;
import org.bouncycastle.asn1.x509.GeneralName;
import org.bouncycastle.asn1.x509.GeneralNames;
import org.bouncycastle.asn1.x509.KeyPurposeId;
import org.bouncycastle.asn1.x509.KeyUsage;
import org.bouncycastle.cert.X509v3CertificateBuilder;
import org.bouncycastle.cert.jcajce.JcaX509CertificateConverter;
import org.bouncycastle.cert.jcajce.JcaX509v3CertificateBuilder;
import org.bouncycastle.operator.OperatorCreationException;
import org.bouncycastle.operator.jcajce.JcaContentSignerBuilder;

/**
 * A key pair and the self-signed certificate for it, valid for {@code 127.0.0.1} only.
 */
@RequiredArgsConstructor(access = PRIVATE)
public class ServerIdentity {

  static final String KEY_ALIAS = "traquity";

  private static final String ADDRESS = "127.0.0.1";
  private static final X500Name NAME = new X500Name("CN=TraQuity");
  private static final int SERIAL_NUMBER_BITS = 128;
  private static final int PEM_LINE_LENGTH = 64;
  private static final Duration VALID_BEFORE_CREATION = Duration.ofDays(1);
  private static final Duration VALID_AFTER_CREATION = Duration.ofDays(365);

  private final PrivateKey privateKey;

  @Getter(PACKAGE)
  private final X509Certificate certificate;

  /**
   * @return the 32 bytes of the SHA-256 hash over the certificate's DER encoding
   */
  public byte[] toFingerprint() {
    try {
      return MessageDigest.getInstance("SHA-256").digest(certificate.getEncoded());
    } catch (GeneralSecurityException e) {
      throw new IllegalStateException("The TLS certificate could not be hashed", e);
    }
  }

  /**
   * Creates a new key pair and the certificate for it.
   *
   * @param now the time of creation, which the validity period of the certificate is based on
   * @return the new identity
   * @throws IllegalStateException if the runtime cannot create the key pair or sign the certificate
   */
  static ServerIdentity create(Instant now) {
    try {
      KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
      generator.initialize(new ECGenParameterSpec("secp256r1"));
      KeyPair keyPair = generator.generateKeyPair();
      return new ServerIdentity(keyPair.getPrivate(), selfSign(keyPair, now));
    } catch (GeneralSecurityException | OperatorCreationException | IOException e) {
      throw new IllegalStateException("The TLS key pair and certificate could not be created", e);
    }
  }

  /**
   * Encodes the certificate.
   *
   * @return the certificate in PEM format, without a trailing line break
   */
  String toPem() {
    try {
      String encoded = Base64.getMimeEncoder(PEM_LINE_LENGTH, "\n".getBytes(US_ASCII)).encodeToString(certificate.getEncoded());
      return "-----BEGIN CERTIFICATE-----\n" + encoded + "\n-----END CERTIFICATE-----";
    } catch (CertificateEncodingException e) {
      throw new IllegalStateException("The TLS certificate could not be encoded", e);
    }
  }

  /**
   * Puts the private key and the certificate into a new key store that exists in memory only.
   *
   * @param password the password that protects the key inside the key store
   * @return the key store, holding a single entry named {@link #KEY_ALIAS}
   */
  KeyStore toKeyStore(String password) {
    try {
      KeyStore keyStore = KeyStore.getInstance("PKCS12");
      keyStore.load(null, null);
      keyStore.setKeyEntry(KEY_ALIAS, privateKey, password.toCharArray(), new Certificate[]{certificate});
      return keyStore;
    } catch (GeneralSecurityException | IOException e) {
      throw new IllegalStateException("The TLS key store could not be created", e);
    }
  }

  private static X509Certificate selfSign(KeyPair keyPair, Instant now)
      throws GeneralSecurityException, OperatorCreationException, IOException {
    X509v3CertificateBuilder builder = new JcaX509v3CertificateBuilder(
        NAME,
        // RFC 5280 requires a positive serial number, setting the lowest bit ensures that
        new BigInteger(SERIAL_NUMBER_BITS, new SecureRandom()).setBit(0),
        Date.from(now.minus(VALID_BEFORE_CREATION)),
        Date.from(now.plus(VALID_AFTER_CREATION)),
        NAME,
        keyPair.getPublic()
    );

    builder.addExtension(subjectAlternativeName, false, new GeneralNames(new GeneralName(iPAddress, ADDRESS)));
    builder.addExtension(basicConstraints, true, new BasicConstraints(false));
    builder.addExtension(keyUsage, true, new KeyUsage(digitalSignature));
    builder.addExtension(extendedKeyUsage, false, new ExtendedKeyUsage(id_kp_serverAuth));
    return new JcaX509CertificateConverter().getCertificate(builder
        .build(new JcaContentSignerBuilder("SHA256withECDSA")
        .build(keyPair.getPrivate())));
  }
}
