package de.as.traquity.common.authorization;

import java.util.Set;

/**
 * A third-party app with its permissions.
 *
 * @param id          identifies the app
 * @param permissions the permissions of the app
 */
public record AuthenticatedThirdPartyApp(long id, Set<Permission> permissions) {}
