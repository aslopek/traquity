package de.as.traquity.common.tls;

import static java.nio.charset.StandardCharsets.US_ASCII;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import java.io.ByteArrayInputStream;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.cert.Certificate;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.security.interfaces.ECPublicKey;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ServerIdentityTest {

  private static final Instant NOW = Instant.parse("2026-12-26T12:00:00Z");

  private ServerIdentity subject;
  private X509Certificate certificate;

  @BeforeEach
  void beforeEach() {
    subject = ServerIdentity.create(NOW);
    certificate = subject.getCertificate();
  }

  @Test
  void create_certificateValidityPeriod() {
    assertThat(certificate.getNotBefore()).isEqualTo("2026-12-25T12:00:00Z");
    assertThat(certificate.getNotAfter()).isEqualTo("2027-12-26T12:00:00Z");
  }

  @Test
  void create_everyCallCreatesANewKeyPairAndCertificate() {
    X509Certificate other = ServerIdentity.create(NOW).getCertificate();

    assertThat(((ECPublicKey) other.getPublicKey()).getW()).isNotEqualTo(((ECPublicKey) certificate.getPublicKey()).getW());
    assertThat(other.getSerialNumber()).isNotEqualTo(certificate.getSerialNumber());
  }

  @Test
  void toPem_ok() throws Exception {
    String pem = subject.toPem();

    assertThat(pem).startsWith("-----BEGIN CERTIFICATE-----\n").endsWith("\n-----END CERTIFICATE-----");
    assertThat(pem.lines()).allSatisfy(line -> assertThat(line).hasSizeBetween(1, 64));
    assertThat(CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(pem.getBytes(US_ASCII))))
        .isEqualTo(certificate);
  }

  @Test
  void toFingerprint_sha256OfTheEncodedCertificate() throws Exception {
    assertThat(subject.toFingerprint()).isEqualTo(MessageDigest.getInstance("SHA-256").digest(certificate.getEncoded()));
  }

  @Test
  void toKeyStore_holdsTheCertificateAndItsPrivateKey() throws Exception {
    KeyStore keyStore = subject.toKeyStore("password");

    assertThat(keyStore.size()).isEqualTo(1);
    assertThat(keyStore.getCertificateChain("traquity")).containsExactly(new Certificate[]{certificate});
    byte[] data = "data".getBytes(US_ASCII);
    Signature signature = Signature.getInstance("SHA256withECDSA");
    signature.initSign((PrivateKey) keyStore.getKey("traquity", "password".toCharArray()));
    signature.update(data);
    byte[] signed = signature.sign();
    signature.initVerify(certificate);
    signature.update(data);
    assertThat(signature.verify(signed)).isTrue();
  }
}
