package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.Permission.SECURITIES_WRITE;
import static java.lang.annotation.ElementType.METHOD;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;

/**
 * Restricts a method to callers allowed to write securities.
 */
@Target(METHOD)
@Retention(RUNTIME)
@RequiresPermission(SECURITIES_WRITE)
public @interface CanWriteSecurities {}
