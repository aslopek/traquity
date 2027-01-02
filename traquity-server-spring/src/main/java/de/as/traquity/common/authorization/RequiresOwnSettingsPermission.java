package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.Permission.TRAQUITY_ADMIN;
import static java.lang.annotation.ElementType.ANNOTATION_TYPE;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;
import org.springframework.security.access.prepost.PreAuthorize;

/**
 * Restricts a method to callers holding {@link Permission#TRAQUITY_ADMIN}, and to callers that hold the given permission and pass their own
 * id. The method needs a parameter named {@code clientId}.
 */
@Target(ANNOTATION_TYPE)
@Retention(RUNTIME)
@PreAuthorize("hasAuthority('{admin}') or (hasAuthority('{value}') and #clientId == authentication.name)")
@interface RequiresOwnSettingsPermission {

  /**
   * @return the permission that grants access to the caller's own settings.
   */
  Permission value();

  /**
   * @return the permission that grants access to the settings of every client. Not meant to be overridden.
   */
  Permission admin() default TRAQUITY_ADMIN;
}
