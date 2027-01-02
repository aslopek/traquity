package de.as.traquity.common.authorization;

import static de.as.traquity.common.authorization.Permission.TRANSACTIONS_READ;
import static java.lang.annotation.ElementType.METHOD;
import static java.lang.annotation.RetentionPolicy.RUNTIME;

import java.lang.annotation.Retention;
import java.lang.annotation.Target;

/**
 * Restricts a method to callers allowed to read transactions.
 */
@Target(METHOD)
@Retention(RUNTIME)
@RequiresPermission(TRANSACTIONS_READ)
public @interface CanReadTransactions {}
