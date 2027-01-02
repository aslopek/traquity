package de.as.traquity.thirdpartyaccess.registration;

import de.as.traquity.thirdpartyaccess.thirdpartyapp.ThirdPartyAppPermission;
import java.util.List;

/**
 * The user's decision on a {@link WaitingRegistrationRequest}.
 *
 * @param decision    whether to accept or reject the request
 * @param permissions the permissions to grant, without meaning for a rejection
 */
public record RegistrationRequestDecision(Decision decision, List<ThirdPartyAppPermission> permissions) {

  public enum Decision {
    ACCEPT,
    REJECT
  }
}
