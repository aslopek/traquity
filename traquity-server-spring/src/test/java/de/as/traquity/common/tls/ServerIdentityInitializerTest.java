package de.as.traquity.common.tls;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;

import de.as.traquity.Application;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.BeanCreationException;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class ServerIdentityInitializerTest {

  private static final String DATABASE_NOT_FOUND = "[90146-";
  private static final String START_MARKER = "===== OPENING TRAQUITY HANDOVER application/pem-certificate-chain =====";

  @TempDir
  private Path directory;

  @Test
  void start_databaseCannotBeOpened_certificateIsHandedOver(CapturedOutput output) {
    String missingDatabase = "jdbc:h2:file:" + directory.resolve("missing") + ";IFEXISTS=TRUE";

    assertThatExceptionOfType(BeanCreationException.class)
        .isThrownBy(() -> SpringApplication.run(Application.class, "--server.port=0", "--server.address=127.0.0.1",
            "--spring.datasource.url=" + missingDatabase))
        .withStackTraceContaining(DATABASE_NOT_FOUND);

    // proves that the certificate is handed over before the database connection is attempted: If it wasn't the START_MARKER wouldn't be
    // printed
    assertThat(output.getOut().lines()).containsOnlyOnce(START_MARKER);
  }
}
