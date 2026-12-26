package de.as.traquity.common.startup;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.springframework.http.MediaType.TEXT_PLAIN;

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import org.junit.jupiter.api.Test;

class StdoutChannelTest {

  private static final String BLOCK = """
      ===== OPENING TRAQUITY HANDOVER text/plain =====
      first
      second
      ===== CLOSING TRAQUITY HANDOVER =====
      """;

  @Test
  void handOver_ok() {
    ByteArrayOutputStream output = new ByteArrayOutputStream();

    new StdoutChannel(new PrintStream(output, false, UTF_8)).handOver(TEXT_PLAIN, "first\nsecond");

    assertThat(output.toString(UTF_8)).isEqualTo(BLOCK);
  }

  @Test
  void handOver_writesTheBlockInASingleCall() {
    PrintStream output = mock(PrintStream.class);

    new StdoutChannel(output).handOver(TEXT_PLAIN, "first\nsecond");

    verify(output).printf("""
        ===== OPENING TRAQUITY HANDOVER %s =====
        %s
        ===== CLOSING TRAQUITY HANDOVER =====
        """, TEXT_PLAIN, "first\nsecond");
    verify(output).flush();
    verifyNoMoreInteractions(output);
  }
}
