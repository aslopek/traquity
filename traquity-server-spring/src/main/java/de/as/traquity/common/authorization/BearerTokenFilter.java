package de.as.traquity.common.authorization;

import de.as.traquity.common.error.UnauthorizedException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Collection;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.preauth.PreAuthenticatedAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Authenticates a request by the token in its {@code Authorization: Bearer} header. The {@link TraquityToken} grants
 * {@link Permission#TRAQUITY_ADMIN}. The token of a third-party app grants the permissions of that app. The name of the authentication is
 * the app's id then.
 */
@RequiredArgsConstructor
class BearerTokenFilter extends OncePerRequestFilter {

  private static final String PRINCIPAL = "TraQuity";
  private static final String SCHEME = "Bearer ";

  private final TraquityToken traquityToken;
  private final ThirdPartyAppAuthenticator thirdPartyAppAuthenticator;

  @Override
  protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);

    if (authorization != null && hasBearerScheme(authorization)) {
      authenticate(authorization.substring(SCHEME.length()));
    }

    filterChain.doFilter(request, response);
  }

  private void authenticate(String token) {
    if (traquityToken.matches(token)) {
      setAuthentication(PRINCIPAL, List.of(Permission.TRAQUITY_ADMIN));
      return;
    }

    try {
      AuthenticatedThirdPartyApp thirdPartyApp = thirdPartyAppAuthenticator.authenticate(token);
      setAuthentication(String.valueOf(thirdPartyApp.id()), thirdPartyApp.permissions());
    } catch (UnauthorizedException e) {
      // no authentication set
    }
  }

  private static void setAuthentication(String principal, Collection<Permission> permissions) {
    SecurityContext context = SecurityContextHolder.createEmptyContext();
    context.setAuthentication(new PreAuthenticatedAuthenticationToken(principal, null, permissions));
    SecurityContextHolder.setContext(context);
  }

  private static boolean hasBearerScheme(String authorization) {
    return authorization.regionMatches(true, 0, SCHEME, 0, SCHEME.length());
  }
}
