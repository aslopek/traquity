package de.as.traquity.common.authorization;

import static java.util.concurrent.TimeUnit.SECONDS;

import java.net.Socket;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.net.http.WebSocketHandshakeException;
import java.security.GeneralSecurityException;
import java.security.cert.X509Certificate;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.LinkedBlockingQueue;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLEngine;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509ExtendedTrustManager;

class SocketClient implements AutoCloseable {

  private final BlockingQueue<String> messages = new LinkedBlockingQueue<>();
  private final CompletableFuture<Integer> closeCode = new CompletableFuture<>();
  private final HttpClient httpClient;
  private final WebSocket webSocket;

  SocketClient(int port, String origin) throws Exception {
    httpClient = HttpClient.newBuilder().sslContext(trustingEveryCertificate()).build();
    WebSocket.Builder builder = httpClient.newWebSocketBuilder();
    if (origin != null) {
      builder.header("Origin", origin);
    }
    try {
      webSocket = builder.buildAsync(URI.create("wss://127.0.0.1:" + port + "/socket"), new Listener()).get(10, SECONDS);
    } catch (ExecutionException e) {
      httpClient.shutdownNow();
      throw e.getCause() instanceof WebSocketHandshakeException handshakeException ? handshakeException : e;
    }
  }

  void send(String message) throws Exception {
    webSocket.sendText(message, true).get(10, SECONDS);
  }

  String nextMessage() throws Exception {
    return messages.poll(10, SECONDS);
  }

  boolean hasMessages() {
    return !messages.isEmpty();
  }

  int closeCode() throws Exception {
    return closeCode.get(10, SECONDS);
  }

  boolean isClosed() {
    return closeCode.isDone();
  }

  @Override
  public void close() {
    webSocket.abort();
    httpClient.shutdownNow();
  }

  private static SSLContext trustingEveryCertificate() throws GeneralSecurityException {
    SSLContext context = SSLContext.getInstance("TLS");
    context.init(null, new TrustManager[]{new TrustEveryCertificate()}, null);
    return context;
  }

  private class Listener implements WebSocket.Listener {

    @Override
    public CompletionStage<?> onText(WebSocket webSocket, CharSequence data, boolean last) {
      messages.add(data.toString());
      webSocket.request(1);
      return null;
    }

    @Override
    public CompletionStage<?> onClose(WebSocket webSocket, int statusCode, String reason) {
      closeCode.complete(statusCode);
      return null;
    }
  }

  private static class TrustEveryCertificate extends X509ExtendedTrustManager {

    @Override
    public void checkClientTrusted(X509Certificate[] chain, String authType, Socket socket) {}

    @Override
    public void checkServerTrusted(X509Certificate[] chain, String authType, Socket socket) {}

    @Override
    public void checkClientTrusted(X509Certificate[] chain, String authType, SSLEngine engine) {}

    @Override
    public void checkServerTrusted(X509Certificate[] chain, String authType, SSLEngine engine) {}

    @Override
    public void checkClientTrusted(X509Certificate[] chain, String authType) {}

    @Override
    public void checkServerTrusted(X509Certificate[] chain, String authType) {}

    @Override
    public X509Certificate[] getAcceptedIssuers() {
      return new X509Certificate[0];
    }
  }
}
