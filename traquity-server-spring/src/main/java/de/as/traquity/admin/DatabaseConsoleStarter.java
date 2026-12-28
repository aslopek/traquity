package de.as.traquity.admin;

import de.as.traquity.common.config.DatabaseConsole;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.stereotype.Component;

/**
 * Starts the {@link DatabaseConsole} with the application if dev mode is on. Runs before the API accepts requests. The application does not
 * start if the console cannot.
 */
@Component
@RequiredArgsConstructor
class DatabaseConsoleStarter implements SmartInitializingSingleton {

  private final AdminService adminService;
  private final DatabaseConsole databaseConsole;

  @Override
  public void afterSingletonsInstantiated() {
    if (adminService.isDevModeActive()) {
      databaseConsole.start();
    }
  }
}
