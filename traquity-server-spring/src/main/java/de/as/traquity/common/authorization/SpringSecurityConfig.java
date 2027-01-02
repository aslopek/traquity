package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.Permission.TRAQUITY_ADMIN;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpStatus.UNAUTHORIZED;
import static org.springframework.security.config.http.SessionCreationPolicy.STATELESS;

import jakarta.servlet.DispatcherType;
import java.time.Duration;
import java.util.List;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.core.annotation.AnnotationTemplateExpressionDefaults;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableMethodSecurity
class SpringSecurityConfig {

  private static final String[] ENTRY_POINTS = {
      "/third-party-access/access-requests",
      "/third-party-access/challenges",
      "/third-party-access/registration-requests"
  };

  private static final Duration PREFLIGHT_MAX_AGE = Duration.ofHours(2);

  @Value("${cors.allowed-origins}")
  private String allowedOrigins;

  /**
   * Enables placeholders such as {@code {value}} in the expressions of security annotations.
   *
   * @return the placeholder settings
   */
  @Bean
  public static AnnotationTemplateExpressionDefaults annotationTemplateExpressionDefaults() {
    return new AnnotationTemplateExpressionDefaults();
  }

  @Bean
  public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration corsConfiguration = new CorsConfiguration();

    if (allowedOrigins != null && !allowedOrigins.isBlank()) {
      corsConfiguration.setAllowedOrigins(List.of(allowedOrigins.split(",")));
    }

    corsConfiguration.setAllowedMethods(List.of("*"));
    corsConfiguration.setAllowedHeaders(List.of("*"));
    corsConfiguration.setMaxAge(PREFLIGHT_MAX_AGE);
    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", corsConfiguration);
    return source;
  }

  /**
   * Requires the {@link TraquityToken} or the token of a third-party app on every request except preflight requests, the entry points an
   * app calls before it has a token and the handshake of the {@link TraquitySocket}, which checks the token itself.
   * While {@link AuthorizationSwitch} is off, every request is served without looking at a token.
   *
   * @param httpSecurity               the builder of the filter chain
   * @param environment                holds the value of the switch
   * @param traquityToken              the token to check requests against, only required while the switch is on
   * @param thirdPartyAppAuthenticator identifies the third-party apps by their tokens
   * @return the filter chain
   */
  @Bean
  public SecurityFilterChain filterChain(HttpSecurity httpSecurity, Environment environment, ObjectProvider<TraquityToken> traquityToken,
      ThirdPartyAppAuthenticator thirdPartyAppAuthenticator) {
    httpSecurity.csrf(AbstractHttpConfigurer::disable)
        .httpBasic(AbstractHttpConfigurer::disable)
        .logout(AbstractHttpConfigurer::disable)
        .cors(c -> c.configurationSource(corsConfigurationSource()))
        .sessionManagement(s -> s.sessionCreationPolicy(STATELESS));

    if (AuthorizationSwitch.isOn(environment)) {
      requireToken(httpSecurity, new BearerTokenFilter(traquityToken.getObject(), thirdPartyAppAuthenticator));
    } else {
      serveEveryRequest(httpSecurity);
    }

    return httpSecurity.build();
  }

  private static void requireToken(HttpSecurity httpSecurity, BearerTokenFilter bearerTokenFilter) {
    httpSecurity.addFilterBefore(bearerTokenFilter, AnonymousAuthenticationFilter.class)
        .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(UNAUTHORIZED)))
        .authorizeHttpRequests(a -> a
            // the container forwards a failed request to the error page without its authentication
            .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
            .requestMatchers(POST, ENTRY_POINTS).permitAll()
            // A page cannot set the Authorization header on a WebSocket handshake, so the handshake passes without a token. The socket
            // expects the token as the first message instead. It closes if that message is anything else or does not arrive in time. The
            // check cannot be registered here, because this chain only sees HTTP requests and no messages.
            .requestMatchers(GET, TraquitySocket.PATH).permitAll()
            .anyRequest().authenticated());
  }

  private static void serveEveryRequest(HttpSecurity httpSecurity) {
    // the pre authorize annotations stay in force, so a request without a token needs the permission that satisfies all of them
    httpSecurity.anonymous(a -> a.authorities(List.of(TRAQUITY_ADMIN)))
        .authorizeHttpRequests(a -> a.anyRequest().permitAll());
  }
}
