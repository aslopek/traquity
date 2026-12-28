package de.as.traquity.admin;

import de.as.traquity.admin.api.model.DatabaseConfigDto;
import de.as.traquity.common.config.DatabaseConsole;
import de.as.traquity.common.error.InternalServerErrorException;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.server.WebServerException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
class AdminServiceImpl implements AdminService {

  private static final String H2_MEMORY_PREFIX = "jdbc:h2:mem";
  private static final String H2_FILE_PREFIX = "jdbc:h2:file:";
  private static final String H2_FILE_TYPE = ".mv.db";

  private static final String DEV_MODE = "dev-mode.active";

  private final ServerConfigurationRepository serverConfigurationRepository;
  private final DatabaseConsole databaseConsole;

  @Value("${spring.datasource.url:}")
  private String datasourceUrl;

  @Value("${spring.datasource.username:}")
  private String datasourceUsername;

  @Value("${spring.datasource.password:}")
  private String datasourcePassword;

  @Override
  public DatabaseConfigDto getDatabaseConfig() {
    DatabaseConfigDto databaseConfigDto = new DatabaseConfigDto();
    databaseConfigDto.setUsername(datasourceUsername);
    databaseConfigDto.setPassword(this.isDevModeActive() ? datasourcePassword : "");
    databaseConfigDto.setConnectionString(datasourceUrl);

    String consoleAddress = databaseConsole.getAddress();
    if (!consoleAddress.isBlank()) {
      databaseConfigDto.setWebInterfaceUrl(consoleAddress);
    }

    if (datasourceUrl.startsWith(H2_FILE_PREFIX) && !datasourceUrl.startsWith(H2_MEMORY_PREFIX)) {
      String home = System.getProperty("user.home").replaceAll("\\\\", "/");
      String path = datasourceUrl.replace(H2_FILE_PREFIX, "").replaceFirst("^~", home);
      path = path.split(";")[0] + H2_FILE_TYPE;
      databaseConfigDto.setFileLocation(path);
    }

    return databaseConfigDto;
  }

  @Override
  public boolean isDevModeActive() {
    Optional<ServerConfigurationEntity> devMode = serverConfigurationRepository.findByConfigKey(DEV_MODE);
    if (devMode.isEmpty()) {
      return false;
    }

    String value = devMode.get().getConfigValue();
    if (value == null) {
      return false;
    }
    return "true".equalsIgnoreCase(value);
  }

  @Override
  @Transactional
  public void setDevModeActive(boolean active) throws InternalServerErrorException {
    Optional<ServerConfigurationEntity> devMode = serverConfigurationRepository.findByConfigKey(DEV_MODE);
    if (devMode.isEmpty()) {
      ServerConfigurationEntity entity = new ServerConfigurationEntity();
      entity.setConfigKey(DEV_MODE);
      entity.setConfigValue(Boolean.toString(active));
      serverConfigurationRepository.saveAndFlush(entity);
    } else {
      devMode.get().setConfigValue(Boolean.toString(active));
      serverConfigurationRepository.saveAndFlush(devMode.get());
    }

    if (active) {
      startDatabaseConsole();
    } else {
      databaseConsole.stop();
    }
  }

  private void startDatabaseConsole() throws InternalServerErrorException {
    try {
      databaseConsole.start();
    } catch (WebServerException e) {
      log.error("The database console could not start, so dev mode stays off", e);
      throw new InternalServerErrorException();
    }
  }
}
