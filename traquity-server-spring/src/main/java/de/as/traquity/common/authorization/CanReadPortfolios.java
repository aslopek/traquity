package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.Permission.PORTFOLIOS_READ;
import static java.lang.annotation.ElementType.METHOD;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;

/**
 * Restricts a method to callers allowed to read portfolios.
 */
@Target(METHOD)
@Retention(RUNTIME)
@RequiresPermission(PORTFOLIOS_READ)
public @interface CanReadPortfolios {}
