package de.as.traquity.admin;

import de.as.traquity.admin.api.model.DatabaseConfigDto;
import de.as.traquity.common.error.InternalServerErrorException;

public interface AdminService {

  /**
   * Returns how the running backend is connected to its database. The password is only filled while development mode
   * is active, and the file location only for a file-backed H2 database.
   */
  DatabaseConfigDto getDatabaseConfig();

  boolean isDevModeActive();

  /**
   * Switches dev mode on or off. The database console listens only while dev mode is on. If the console cannot start, dev mode stays off.
   *
   * @param active whether dev mode is on from now on
   * @throws InternalServerErrorException if the console cannot start
   */
  void setDevModeActive(boolean active) throws InternalServerErrorException;
}
