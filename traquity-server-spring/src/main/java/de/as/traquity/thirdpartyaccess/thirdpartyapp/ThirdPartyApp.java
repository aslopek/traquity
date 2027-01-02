package de.as.traquity.thirdpartyaccess.thirdpartyapp;

import static java.util.stream.Collectors.toUnmodifiableSet;

import de.as.traquity.common.authorization.Permission;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;

/**
 * A registered third-party app.
 *
 * @param id               identifies the app in the database
 * @param name             the name the app declared for itself
 * @param registrationDate the day the user registered the app
 * @param permissions      the granted permissions. An area missing here is not granted
 * @param sessionExpiresAt  when the app's session expires, {@code null} if there is no active session
 */
public record ThirdPartyApp(
    long id,
    String name,
    LocalDate registrationDate,
    List<ThirdPartyAppPermission> permissions,
    OffsetDateTime sessionExpiresAt
) {

  /**
   * @return the permissions of every granted area, or an empty set if no access is granted
   */
  public Set<Permission> toAuthorities() {
    return permissions.stream()
        .flatMap(permission -> permission.area().getPermissions(permission.access()).stream())
        .collect(toUnmodifiableSet());
  }
}
