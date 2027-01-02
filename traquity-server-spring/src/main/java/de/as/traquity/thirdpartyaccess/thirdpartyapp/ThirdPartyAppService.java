package de.as.traquity.thirdpartyaccess.thirdpartyapp;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.ConflictException;
import java.util.List;

/**
 * The third-party apps registered in the database.
 */
public interface ThirdPartyAppService {

  /**
   * Returns every registered app.
   *
   * @return the apps, or an empty list if none is registered
   */
  List<ThirdPartyApp> getThirdPartyApps();

  /**
   * Stores an app.
   *
   * @param name        the name the third-party app declared for itself
   * @param publicKey   the third-party app's encoded public key
   * @param permissions the permissions to grant; missing areas in the list count as 'no permission'
   * @return the stored app
   * @throws ConflictException if another third-party app has the name or the public key
   */
  ThirdPartyApp createThirdPartyApp(String name, byte[] publicKey, List<ThirdPartyAppPermission> permissions) throws ConflictException;

  /**
   * Verifies that no third-party app is registered with the given name or the given public key.
   *
   * @param name      the name, compared ignoring letter case
   * @param publicKey the encoded public key
   * @throws ConflictException if an app has the name or the public key
   */
  void verifyUnregistered(String name, byte[] publicKey) throws ConflictException;

  /**
   * Verifies that permissions can be granted.
   *
   * @param permissions the permissions to check
   * @throws BadRequestException if an area is listed twice, or an area does not offer the access listed for it
   */
  void verifyPermissions(List<ThirdPartyAppPermission> permissions) throws BadRequestException;
}
