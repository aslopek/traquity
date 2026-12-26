package de.as.traquity.common.tls;

import static java.nio.charset.StandardCharsets.US_ASCII;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.KeyStore;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.util.Arrays;
import java.util.Base64;
import java.util.List;
import java.util.function.Consumer;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLException;
import javax.net.ssl.SSLHandshakeException;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSession;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.TrustManagerFactory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

@ExtendWith(OutputCaptureExtension.class) // registered before the Spring extension, so it captures the start of the application, too
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "server.address=127.0.0.1")
@DirtiesContext
class HttpsIntegrationTest {

  private static final String START_MARKER = "===== BEGIN TRAQUITY HANDOVER application/pem-certificate-chain =====";
  private static final String END_MARKER = "===== END TRAQUITY HANDOVER =====";
  private static final String PROTOCOL = "TLSv1.3";
  private static final String KEY_EXCHANGE = "X25519MLKEM768";
  private static final String CIPHER_SUITE = "TLS_AES_256_GCM_SHA384";

  @LocalServerPort
  private int port;

  @Autowired
  private RestTemplate restTemplate;

  private List<String> outputLines;
  private List<String> handedOver;
  private SSLContext trustingContext;

  @BeforeEach
  void beforeEach(CapturedOutput output) throws Exception {
    outputLines = output.getOut().lines().toList();
    handedOver = outputLines.subList(outputLines.indexOf(START_MARKER) + 1, outputLines.indexOf(END_MARKER));
    trustingContext = trusting(String.join("\n", handedOver));
  }

  @Test
  void request_allowedOrigin_served() throws Exception {
    HttpResponse<String> response = get("https", "http://localhost:1234");

    assertThat(response.statusCode()).isEqualTo(200);
    assertThat(response.body()).isEqualTo(String.valueOf(ProcessHandle.current().pid()));
    assertThat(response.headers().firstValue("Access-Control-Allow-Origin")).hasValue("http://localhost:1234");
  }

  @Test
  void request_otherOrigin_forbidden() throws Exception {
    HttpResponse<String> response = get("https", "http://localhost:1236");

    assertThat(response.statusCode()).isEqualTo(403);
    assertThat(response.headers().firstValue("Access-Control-Allow-Origin")).isEmpty();
  }

  @Test
  void request_plainHttp_notServed() throws Exception {
    HttpResponse<String> response = get("http", "http://localhost:1234");

    assertThat(response.statusCode()).isEqualTo(400);
    assertThat(response.body()).doesNotContain(String.valueOf(ProcessHandle.current().pid()));
  }

  @Test
  void start_certificateHandedOverInOneBlock() throws Exception {
    byte[] presented = handshake(parameters -> {}).getPeerCertificates()[0].getEncoded();

    assertThat(outputLines).containsOnlyOnce(START_MARKER).containsOnlyOnce(END_MARKER);
    assertThat(handedOver).startsWith("-----BEGIN CERTIFICATE-----").endsWith("-----END CERTIFICATE-----");
    assertThat(Base64.getDecoder().decode(String.join("", handedOver.subList(1, handedOver.size() - 1)))).isEqualTo(presented);
  }

  @Test
  void certificate_validForTheLoopbackAddressOnlyAndSelfSigned() throws Exception {
    X509Certificate[] chain = (X509Certificate[]) handshake(parameters -> {}).getPeerCertificates();

    assertThat(chain).hasSize(1);
    assertThat(chain[0].getSubjectAlternativeNames()).containsExactly(List.of(7, "127.0.0.1"));
    assertThat(chain[0].getIssuerX500Principal()).isEqualTo(chain[0].getSubjectX500Principal());
    assertThatCode(() -> chain[0].verify(chain[0].getPublicKey())).doesNotThrowAnyException();
  }

  @Test
  void handshake_onlyTheAcceptedParameters_ok() throws Exception {
    SSLSession session = handshake(parameters -> {
      parameters.setProtocols(new String[]{PROTOCOL});
      parameters.setNamedGroups(new String[]{KEY_EXCHANGE});
      parameters.setCipherSuites(new String[]{CIPHER_SUITE});
    });

    assertThat(session.getProtocol()).isEqualTo(PROTOCOL);
    assertThat(session.getCipherSuite()).isEqualTo(CIPHER_SUITE);
  }

  @Test
  void handshake_everyOtherKeyExchange_refused() {
    assertThatThrownBy(() -> handshake(parameters -> parameters.setNamedGroups(without(parameters.getNamedGroups(), KEY_EXCHANGE))))
        .isInstanceOf(SSLException.class)
        .hasMessageContaining("Received fatal alert");
  }

  @Test
  void handshake_everyOtherCipherSuite_refused() {
    assertThatThrownBy(() -> handshake(parameters -> parameters.setCipherSuites(without(parameters.getCipherSuites(), CIPHER_SUITE))))
        .isInstanceOf(SSLException.class)
        .hasMessageContaining("Received fatal alert");
  }

  @Test
  void handshake_everyOtherProtocol_refused() {
    assertThatThrownBy(() -> handshake(parameters -> parameters.setProtocols(without(parameters.getProtocols(), PROTOCOL))))
        .isInstanceOf(SSLException.class)
        .hasMessageContaining("Received fatal alert");
  }

  @Test
  void connectionToAnotherHost_ownCertificateNotAccepted() {
    assertThatThrownBy(() -> restTemplate.getForObject(url("https"), String.class))
        .isInstanceOf(ResourceAccessException.class)
        .hasCauseInstanceOf(SSLHandshakeException.class);
  }

  private HttpResponse<String> get(String scheme, String origin) throws IOException, InterruptedException {
    try (HttpClient client = HttpClient.newBuilder().sslContext(trustingContext).build()) {
      return client.send(HttpRequest.newBuilder(url(scheme)).header("Origin", origin).build(), HttpResponse.BodyHandlers.ofString());
    }
  }

  private URI url(String scheme) {
    return URI.create(scheme + "://127.0.0.1:" + port + "/admin/pid");
  }

  private SSLSession handshake(Consumer<SSLParameters> restriction) throws IOException {
    try (SSLSocket socket = (SSLSocket) trustingContext.getSocketFactory().createSocket("127.0.0.1", port)) {
      SSLParameters parameters = socket.getSSLParameters();
      restriction.accept(parameters);
      socket.setSSLParameters(parameters);
      socket.startHandshake();
      return socket.getSession();
    }
  }

  private static String[] without(String[] values, String excluded) {
    assertThat(values).contains(excluded).hasSizeGreaterThan(1);
    return Arrays.stream(values).filter(value -> !value.equals(excluded)).toArray(String[]::new);
  }

  private static SSLContext trusting(String pem) throws Exception {
    KeyStore trustStore = KeyStore.getInstance("PKCS12");
    trustStore.load(null, null);
    trustStore.setCertificateEntry("backend",
        CertificateFactory.getInstance("X.509").generateCertificate(new ByteArrayInputStream(pem.getBytes(US_ASCII))));
    TrustManagerFactory trustManagers = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
    trustManagers.init(trustStore);
    SSLContext context = SSLContext.getInstance("TLS");
    context.init(null, trustManagers.getTrustManagers(), null);
    return context;
  }
}
