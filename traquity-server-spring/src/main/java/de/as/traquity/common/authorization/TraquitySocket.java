package de.as.traquity.common.authorization;

import static java.util.concurrent.TimeUnit.MILLISECONDS;
import static org.springframework.web.socket.CloseStatus.POLICY_VIOLATION;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.databind.json.JsonMapper;

/**
 * The WebSocket behind {@link TraquityChannel}. A client sends the {@link TraquityToken} as its first message and is accepted with a
 * message of the subject {@code ready}. The socket closes if the first message is anything else, or if none arrives within the
 * {@link TokenTimeLimit}. While {@link AuthorizationSwitch} is off, every client is accepted at once. See
 * {@code architecture/security.md}, ADR-013.
 */
@Slf4j
@Component
class TraquitySocket extends TextWebSocketHandler implements TraquityChannel {

  static final String PATH = "/socket";

  private static final String READY = "ready";
  private static final Duration SEND_TIME_LIMIT = Duration.ofSeconds(5);
  private static final int SEND_BUFFER_LIMIT_IN_BYTES = 16 * 1024;

  private final Map<String, WebSocketSession> acceptedSessions = new ConcurrentHashMap<>();

  /** {@code null} indicates clients are accepted without a token */
  private final TraquityToken traquityToken;
  private final TokenTimeLimit tokenTimeLimit;
  private final JsonMapper jsonMapper;

  TraquitySocket(Environment environment, ObjectProvider<TraquityToken> traquityToken, TokenTimeLimit tokenTimeLimit,
      JsonMapper jsonMapper) {
    this.traquityToken = AuthorizationSwitch.isOn(environment) ? traquityToken.getObject() : null;
    this.tokenTimeLimit = tokenTimeLimit;
    this.jsonMapper = jsonMapper;
  }

  @Override
  public void send(TraquitySubject subject) {
    TextMessage textMessage = toTextMessage(subject.getText());
    acceptedSessions.values().forEach(session -> send(session, textMessage));
  }

  @Override
  public void afterConnectionEstablished(WebSocketSession session) {
    if (traquityToken == null) {
      accept(session);
    } else {
      CompletableFuture.delayedExecutor(tokenTimeLimit.get().toMillis(), MILLISECONDS).execute(() -> rejectUnlessAccepted(session));
    }
  }

  @Override
  public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
    acceptedSessions.remove(session.getId());
  }

  @Override
  protected void handleTextMessage(WebSocketSession session, TextMessage message) {
    if (isAccepted(session)) {
      return;
    }
    if (traquityToken.matches(message.getPayload())) {
      accept(session);
    } else {
      reject(session);
    }
  }

  private boolean isAccepted(WebSocketSession session) {
    return acceptedSessions.containsKey(session.getId());
  }

  private void accept(WebSocketSession session) {
    WebSocketSession concurrentSession =
        new ConcurrentWebSocketSessionDecorator(session, (int) SEND_TIME_LIMIT.toMillis(), SEND_BUFFER_LIMIT_IN_BYTES);
    acceptedSessions.put(session.getId(), concurrentSession);
    send(concurrentSession, toTextMessage(READY));
  }

  private TextMessage toTextMessage(String subject) {
    return new TextMessage(jsonMapper.writeValueAsString(new Message(subject)));
  }

  private void rejectUnlessAccepted(WebSocketSession session) {
    if (!isAccepted(session)) {
      reject(session);
    }
  }

  private static void reject(WebSocketSession session) {
    try {
      session.close(POLICY_VIOLATION);
    } catch (IOException e) {
      log.warn("A socket could not be closed: {}", e.getMessage());
    }
  }

  private static void send(WebSocketSession session, TextMessage message) {
    try {
      session.sendMessage(message);
    } catch (IOException | RuntimeException e) {
      log.warn("A message could not be sent: {}", e.getMessage());
    }
  }

  private record Message(String subject) {}
}
