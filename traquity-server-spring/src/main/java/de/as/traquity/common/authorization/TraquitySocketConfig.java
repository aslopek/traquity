package de.as.traquity.common.authorization;

import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

/**
 * Serves the {@link TraquitySocket} to the allowed CORS origins only.
 */
@Configuration
@EnableWebSocket
class TraquitySocketConfig implements WebSocketConfigurer {

  private final TraquitySocket traquitySocket;
  private final String[] allowedOrigins;

  TraquitySocketConfig(TraquitySocket traquitySocket,
                       @Value("${cors.allowed-origins}") String[] allowedOrigins) {
    this.traquitySocket = traquitySocket;
    this.allowedOrigins = allowedOrigins;
  }

  @Override
  public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
    registry.addHandler(traquitySocket, TraquitySocket.PATH)
        .setAllowedOrigins(allowedOrigins)
        // Spring's own check lets a handshake without an Origin header pass
        .addInterceptors(new AllowedOriginInterceptor(List.of(allowedOrigins)));
  }
}
