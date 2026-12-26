package de.as.traquity.common.tls;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import de.as.traquity.Application;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class ServerIdentityInitializerTest {

  private static final String DATABASE_NOT_FOUND = "[90146-";
  private static final String START_MARKER = "===== BEGIN TRAQUITY HANDOVER application/pem-certificate-chain =====";

  @TempDir
  private Path directory;

  @Test
  void start_databaseCannotBeOpened_certificateIsHandedOver(CapturedOutput output) {
    String missingDatabase = "jdbc:h2:file:" + directory.resolve("missing") + ";IFEXISTS=TRUE";

    assertThatThrownBy(() -> SpringApplication.run(Application.class, "--server.port=0", "--server.address=127.0.0.1",
        "--spring.datasource.url=" + missingDatabase)).hasStackTraceContaining(DATABASE_NOT_FOUND);

    assertThat(output.getOut().lines()).containsOnlyOnce(START_MARKER);
  }
}
