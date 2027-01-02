package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.Permission.OWN_SETTINGS_READ;
import static java.lang.annotation.ElementType.METHOD;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;

/**
 * Restricts a method to callers allowed to read their own settings.
 */
@Target(METHOD)
@Retention(RUNTIME)
@RequiresOwnSettingsPermission(OWN_SETTINGS_READ)
public @interface CanReadOwnSettings {}
