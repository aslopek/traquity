package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.Permission.TRAQUITY_ADMIN;
import static java.lang.annotation.ElementType.ANNOTATION_TYPE;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;
import org.springframework.security.access.prepost.PreAuthorize;

/**
 * Restricts a method to callers holding the given permission or {@link Permission#TRAQUITY_ADMIN}.
 */
@Target(ANNOTATION_TYPE)
@Retention(RUNTIME)
@PreAuthorize("hasAnyAuthority('{admin}', '{value}')")
@interface RequiresPermission {

  /**
   * @return the permission that grants access.
   */
  Permission value();

  /**
   * @return the permission that grants access regardless of {@link #value()}. Not meant to be overridden.
   */
  Permission admin() default TRAQUITY_ADMIN;
}
