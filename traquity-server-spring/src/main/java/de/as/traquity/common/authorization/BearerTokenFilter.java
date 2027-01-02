package de.as.traquity.common.authorization;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.preauth.PreAuthenticatedAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Authenticates a request holding the {@link TraquityToken} in its {@code Authorization: Bearer} header and grants it
 * {@link Permission#TRAQUITY_ADMIN}. Any other request passes unauthenticated.
 */
@RequiredArgsConstructor
class BearerTokenFilter extends OncePerRequestFilter {

  private static final String PRINCIPAL = "TraQuity";
  private static final String SCHEME = "Bearer ";

  private final TraquityToken traquityToken;

  @Override
  protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);

    if (authorization != null && hasBearerScheme(authorization) && traquityToken.matches(authorization.substring(SCHEME.length()))) {
      SecurityContext context = SecurityContextHolder.createEmptyContext();
      context.setAuthentication(new PreAuthenticatedAuthenticationToken(PRINCIPAL, null, List.of(Permission.TRAQUITY_ADMIN)));
      SecurityContextHolder.setContext(context);
    }

    filterChain.doFilter(request, response);
  }

  private static boolean hasBearerScheme(String authorization) {
    return authorization.regionMatches(true, 0, SCHEME, 0, SCHEME.length());
  }
}
