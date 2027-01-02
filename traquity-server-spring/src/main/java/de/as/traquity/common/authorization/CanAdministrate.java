package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.Permission.TRAQUITY_ADMIN;
import static java.lang.annotation.ElementType.METHOD;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;

/**
 * Restricts a method to callers holding {@link Permission#TRAQUITY_ADMIN}.
 */
@Target(METHOD)
@Retention(RUNTIME)
@RequiresPermission(TRAQUITY_ADMIN)
public @interface CanAdministrate {}
