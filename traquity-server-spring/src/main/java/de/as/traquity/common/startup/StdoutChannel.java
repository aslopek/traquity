package de.as.traquity.common.startup;

import java.io.PrintStream;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;

/**
 * Writes marked blocks to a {@link PrintStream}. A block is a start marker line naming the media type of the content, the content lines and
 * an end marker line:
 *
 * <pre>
 * ===== OPENING TRAQUITY HANDOVER text/plain =====
 * content
 * ===== CLOSING TRAQUITY HANDOVER =====
 * </pre>
 */
@RequiredArgsConstructor
public class StdoutChannel {

  private static final String BLOCK = """
      ===== OPENING TRAQUITY HANDOVER %s =====
      %s
      ===== CLOSING TRAQUITY HANDOVER =====
      """;

  private final PrintStream output;

  /**
   * Writes one block.
   *
   * @param contentType the media type of the content
   * @param content     the content lines, without a trailing line break and without a line that equals the end marker
   */
  public void handOver(MediaType contentType, String content) {
    output.printf(BLOCK, contentType, content);
    output.flush();
  }
}
