package de.as.traquity.common.tls;

import static java.net.HttpURLConnection.HTTP_BAD_REQUEST;
import static java.net.HttpURLConnection.HTTP_NOT_FOUND;
import static java.net.HttpURLConnection.HTTP_OK;
import static java.nio.charset.StandardCharsets.US_ASCII;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.admin.api.model.DatabaseConfigDto;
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
import java.util.regex.MatchResult;
import java.util.regex.Pattern;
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
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.util.TestSocketUtils;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

@ExtendWith(OutputCaptureExtension.class) // registered before the Spring extension, so it captures the start of the application, too
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "server.address=127.0.0.1",
    "server.h2.console.enabled=true",
    "spring.liquibase.change-log=classpath:db/liquibase-dev.xml" // has dev mode on, so the console listens from the start
})
@DirtiesContext
class HttpsIntegrationTest {

  private static final String CERTIFICATE_START_MARKER = "===== OPENING TRAQUITY HANDOVER application/pem-certificate-chain =====";
  private static final String TOKEN_START_MARKER = "===== OPENING TRAQUITY HANDOVER application/vnd.traquity.token =====";
  private static final String END_MARKER = "===== CLOSING TRAQUITY HANDOVER =====";
  private static final String PROTOCOL = "TLSv1.3";
  private static final String KEY_EXCHANGE = "X25519MLKEM768";
  private static final String CIPHER_SUITE = "TLS_AES_256_GCM_SHA384";
  private static final Pattern CONSOLE_SESSION = Pattern.compile("login\\.jsp\\?jsessionid=[0-9a-f]{32}");
  private static final String CONSOLE_LOGIN_FORM = "<form name=\"login\"";
  private static final int CONSOLE_PORT = TestSocketUtils.findAvailableTcpPort();

  @LocalServerPort
  private int port;

  @Autowired
  private RestTemplate restTemplate;

  private List<String> outputLines;
  private List<String> certificateBlock;
  private List<String> tokenBlock;
  private SSLContext trustingContext;

  @DynamicPropertySource
  static void consolePort(DynamicPropertyRegistry registry) {
    registry.add("server.h2.console.port", () -> CONSOLE_PORT);
  }

  @BeforeEach
  void beforeEach(CapturedOutput output) throws Exception {
    outputLines = output.getOut().lines().toList();
    certificateBlock = blockAfter(CERTIFICATE_START_MARKER);
    tokenBlock = blockAfter(TOKEN_START_MARKER);
    trustingContext = trusting(String.join("\n", certificateBlock));
  }

  @Test
  void request_api_servedAndNotAllowedInAFrame() throws Exception {
    HttpResponse<String> response = send(authorized("/admin/pid"));

    assertThat(response.statusCode()).isEqualTo(HTTP_OK);
    assertThat(response.headers().firstValue("X-Frame-Options")).hasValue("DENY");
  }

  @Test
  void request_consoleLoginPage_servedAndAllowedInAFrame() throws Exception {
    String entryPage = send(HttpRequest.newBuilder(url("https", Listener.CONSOLE, "/"))).body();
    String loginPage = CONSOLE_SESSION.matcher(entryPage).results().map(MatchResult::group).findFirst().orElseThrow();

    HttpResponse<String> response = send(HttpRequest.newBuilder(url("https", Listener.CONSOLE, "/" + loginPage)));

    assertThat(response.statusCode()).isEqualTo(HTTP_OK);
    assertThat(response.body()).contains(CONSOLE_LOGIN_FORM);
    assertThat(response.headers().map()).doesNotContainKeys("X-Frame-Options", "Content-Security-Policy");
  }

  @Test
  void request_consoleOverPlainHttp_notServed() throws Exception {
    HttpResponse<String> response = send(HttpRequest.newBuilder(url("http", Listener.CONSOLE, "/")));

    assertThat(response.statusCode()).isEqualTo(HTTP_BAD_REQUEST);
    assertThat(response.body()).doesNotContainPattern(CONSOLE_SESSION).doesNotContain(CONSOLE_LOGIN_FORM);
  }

  @Test
  void request_consoleFormAboveTheDefaultLimitOfTomcat_accepted() throws Exception {
    HttpResponse<String> response = send(HttpRequest.newBuilder(url("https", Listener.CONSOLE, "/query.do"))
        .header("Content-Type", "application/x-www-form-urlencoded")
        .POST(HttpRequest.BodyPublishers.ofString("sql=" + "-".repeat(3 * 1024 * 1024))));

    assertThat(response.statusCode()).isEqualTo(HTTP_OK);
  }

  @Test
  void getDatabaseConfig_consoleAddressUsesHttps() throws Exception {
    HttpResponse<String> response = send(authorized("/admin/database"));

    assertThat(new ObjectMapper().readValue(response.body(), DatabaseConfigDto.class).getWebInterfaceUrl())
        .isEqualTo("https://127.0.0.1:" + CONSOLE_PORT);
  }

  @ParameterizedTest
  @EnumSource
  void start_certificateHandedOverInOneBlock(Listener listener) throws Exception {
    byte[] presented = handshake(listener, parameters -> {}).getPeerCertificates()[0].getEncoded();

    assertThat(outputLines).containsOnlyOnce(CERTIFICATE_START_MARKER);
    assertThat(certificateBlock).startsWith("-----BEGIN CERTIFICATE-----").endsWith("-----END CERTIFICATE-----");
    assertThat(Base64.getDecoder().decode(String.join("", certificateBlock.subList(1, certificateBlock.size() - 1)))).isEqualTo(presented);
  }

  @Test
  void start_tokenHandedOverInOneBlock() throws Exception {
    HttpResponse<String> response = send(authorized("/admin/pid"));

    assertThat(outputLines).containsOnlyOnce(TOKEN_START_MARKER);
    assertThat(tokenBlock).hasSize(1);
    assertThat(response.statusCode()).isEqualTo(HTTP_OK);
    assertThat(response.body()).isEqualTo(String.valueOf(ProcessHandle.current().pid()));
  }

  @Test
  void certificate_validForTheLoopbackAddressOnlyAndSelfSigned() throws Exception {
    X509Certificate[] chain = (X509Certificate[]) handshake(Listener.API, parameters -> {}).getPeerCertificates();

    assertThat(chain).hasSize(1);
    assertThat(chain[0].getSubjectAlternativeNames()).containsExactly(List.of(7, "127.0.0.1"));
    assertThat(chain[0].getIssuerX500Principal()).isEqualTo(chain[0].getSubjectX500Principal());
    assertThatCode(() -> chain[0].verify(chain[0].getPublicKey())).doesNotThrowAnyException();
  }

  @ParameterizedTest
  @EnumSource
  void handshake_acceptedParameters_ok(Listener listener) throws Exception {
    SSLSession session = handshake(listener, parameters -> {
      parameters.setProtocols(new String[]{PROTOCOL});
      parameters.setNamedGroups(new String[]{KEY_EXCHANGE});
      parameters.setCipherSuites(new String[]{CIPHER_SUITE});
    });

    assertThat(session.getProtocol()).isEqualTo(PROTOCOL);
    assertThat(session.getCipherSuite()).isEqualTo(CIPHER_SUITE);
  }

  @ParameterizedTest
  @EnumSource
  void handshake_everyOtherKeyExchange_refused(Listener listener) {
    assertThatExceptionOfType(SSLException.class)
        .isThrownBy(() -> handshake(listener, parameters -> parameters.setNamedGroups(without(parameters.getNamedGroups(), KEY_EXCHANGE))))
        .withMessageContaining("Received fatal alert");
  }

  @ParameterizedTest
  @EnumSource
  void handshake_everyOtherCipherSuite_refused(Listener listener) {
    assertThatExceptionOfType(SSLException.class)
        .isThrownBy(() ->
            handshake(listener, parameters -> parameters.setCipherSuites(without(parameters.getCipherSuites(), CIPHER_SUITE))))
        .withMessageContaining("Received fatal alert");
  }

  @ParameterizedTest
  @EnumSource
  void handshake_everyOtherProtocol_refused(Listener listener) {
    assertThatExceptionOfType(SSLException.class)
        .isThrownBy(() -> handshake(listener, parameters -> parameters.setProtocols(without(parameters.getProtocols(), PROTOCOL))))
        .withMessageContaining("Received fatal alert");
  }

  @Test
  void connectionToAnotherHost_ownCertificateNotAccepted() {
    assertThatExceptionOfType(ResourceAccessException.class)
        .isThrownBy(() -> restTemplate.getForObject(url("https", Listener.API, "/admin/pid"), String.class))
        .withCauseInstanceOf(SSLHandshakeException.class);
  }

  private HttpRequest.Builder authorized(String path) {
    return HttpRequest.newBuilder(url("https", Listener.API, path)).header("Authorization", "Bearer " + tokenBlock.getFirst());
  }

  private HttpResponse<String> send(HttpRequest.Builder request) throws IOException, InterruptedException {
    try (HttpClient client = HttpClient.newBuilder().sslContext(trustingContext).build()) {
      return client.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }
  }

  private List<String> blockAfter(String startMarker) {
    List<String> followingLines = outputLines.subList(outputLines.indexOf(startMarker) + 1, outputLines.size());
    return followingLines.subList(0, followingLines.indexOf(END_MARKER));
  }

  private URI url(String scheme, Listener listener, String path) {
    return URI.create(scheme + "://127.0.0.1:" + portOf(listener) + path);
  }

  private int portOf(Listener listener) {
    return switch (listener) {
      case API -> port;
      case CONSOLE -> CONSOLE_PORT;
    };
  }

  private SSLSession handshake(Listener listener, Consumer<SSLParameters> restriction) throws IOException {
    try (SSLSocket socket = (SSLSocket) trustingContext.getSocketFactory().createSocket("127.0.0.1", portOf(listener))) {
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

  private enum Listener {
    API,
    CONSOLE
  }
}
