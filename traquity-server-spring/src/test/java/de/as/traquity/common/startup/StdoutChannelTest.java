package de.as.traquity.common.startup;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class StdoutChannelTest {

  private static final String BLOCK = """
      ===== BEGIN TRAQUITY HANDOVER text/plain =====
      first
      second
      ===== END TRAQUITY HANDOVER =====
      """;

  @Test
  void handOver_ok() {
    ByteArrayOutputStream output = new ByteArrayOutputStream();

    new StdoutChannel(new PrintStream(output, false, UTF_8)).handOver(MediaType.TEXT_PLAIN, "first\nsecond");

    assertThat(output.toString(UTF_8)).isEqualTo(BLOCK);
  }

  @Test
  void handOver_writesTheBlockInASingleCall() {
    PrintStream output = mock(PrintStream.class);

    new StdoutChannel(output).handOver(MediaType.TEXT_PLAIN, "first\nsecond");

    verify(output).print(BLOCK);
    verify(output).flush();
    verifyNoMoreInteractions(output);
  }
}
