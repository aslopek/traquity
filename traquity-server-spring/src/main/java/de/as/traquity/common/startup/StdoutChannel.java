package de.as.traquity.common.startup;

import java.io.PrintStream;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;

/**
 * Writes marked blocks to a {@link PrintStream}. A block is a start marker line naming the media type of the content, the content lines and
 * an end marker line:
 *
 * <pre>
 * ===== BEGIN TRAQUITY HANDOVER text/plain =====
 * content
 * ===== END TRAQUITY HANDOVER =====
 * </pre>
 */
@RequiredArgsConstructor
public class StdoutChannel {

  private static final String BLOCK = """
      ===== BEGIN TRAQUITY HANDOVER %s =====
      %s
      ===== END TRAQUITY HANDOVER =====
      """;

  private final PrintStream output;

  /**
   * Writes one block. No line another thread writes to the same stream ends up inside it.
   *
   * @param contentType the media type of the content
   * @param content     the content lines, without a trailing line break and without a line that equals the end marker
   */
  public void handOver(MediaType contentType, String content) {
    // a single call: PrintStream locks per call, so a block written line by line could be interrupted by a log line
    output.print(BLOCK.formatted(contentType, content));
    output.flush();
  }
}
