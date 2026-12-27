package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.Permission.DIVIDEND_ANNOUNCEMENTS_WRITE;
import static java.lang.annotation.ElementType.METHOD;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;

/**
 * Restricts a method to callers allowed to write dividend announcements.
 */
@Target(METHOD)
@Retention(RUNTIME)
@RequiresPermission(DIVIDEND_ANNOUNCEMENTS_WRITE)
public @interface CanWriteDividendAnnouncements {}
