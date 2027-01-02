package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.Permission.HISTORICAL_SECURITY_PRICES_WRITE;
import static java.lang.annotation.ElementType.METHOD;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;

/**
 * Restricts a method to callers allowed to write historical security prices.
 */
@Target(METHOD)
@Retention(RUNTIME)
@RequiresPermission(HISTORICAL_SECURITY_PRICES_WRITE)
public @interface CanWriteHistoricalSecurityPrices {}
