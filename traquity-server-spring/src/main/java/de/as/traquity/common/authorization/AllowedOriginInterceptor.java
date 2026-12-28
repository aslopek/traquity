package de.as.traquity.common.authorization;

import static org.springframework.http.HttpStatus.FORBIDDEN;

import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.server.HandshakeInterceptor;

/**
 * Rejects a WebSocket handshake with {@code 403} unless its {@code Origin} header is one of the allowed origins.
 */
@RequiredArgsConstructor
class AllowedOriginInterceptor implements HandshakeInterceptor {

  private final List<String> allowedOrigins;

  @Override
  public boolean beforeHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler handler,
      Map<String, Object> attributes) {
    String origin = request.getHeaders().getOrigin();
    if (origin != null && allowedOrigins.contains(origin)) {
      return true;
    }
    response.setStatusCode(FORBIDDEN);
    return false;
  }

  @Override
  public void afterHandshake(ServerHttpRequest request, ServerHttpResponse response, WebSocketHandler handler, Exception exception) {}
}
