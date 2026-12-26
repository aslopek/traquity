package de.as.traquity.common.tls;

import static java.nio.charset.StandardCharsets.US_ASCII;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

import java.io.ByteArrayInputStream;
import java.security.KeyStore;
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
  private static final int IP_ADDRESS = 7; // the GeneralName type of RFC 5280
  private static final String SERVER_AUTHENTICATION = "1.3.6.1.5.5.7.3.1";

  private ServerIdentity subject;
  private X509Certificate certificate;

  @BeforeEach
  void beforeEach() {
    subject = ServerIdentity.create(NOW);
    certificate = subject.getCertificate();
  }

  @Test
  void create_certificateIsValidForTheLoopbackAddressOnly() throws Exception {
    assertThat(certificate.getSubjectAlternativeNames()).containsExactly(List.of(IP_ADDRESS, "127.0.0.1"));
  }

  @Test
  void create_certificateIsSelfSigned() {
    assertThat(certificate.getIssuerX500Principal()).isEqualTo(certificate.getSubjectX500Principal());
    assertThatCode(() -> certificate.verify(certificate.getPublicKey())).doesNotThrowAnyException();
  }

  @Test
  void create_certificateIsNoCertificateAuthority() throws Exception {
    assertThat(certificate.getBasicConstraints()).isEqualTo(-1);
    assertThat(certificate.getExtendedKeyUsage()).containsExactly(SERVER_AUTHENTICATION);
    assertThat(certificate.getKeyUsage()).containsExactly(true, false, false, false, false, false, false, false, false);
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
