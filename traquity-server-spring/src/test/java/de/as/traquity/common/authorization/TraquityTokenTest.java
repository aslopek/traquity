package de.as.traquity.common.authorization;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Base64;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class TraquityTokenTest {

  private TraquityToken subject;

  @BeforeEach
  void beforeEach() {
    subject = TraquityToken.create();
  }

  @Test
  void toText_unpaddedBase64UrlOf256Bits() {
    assertThat(subject.toText()).matches("[A-Za-z0-9_-]{43}");
    assertThat(Base64.getUrlDecoder().decode(subject.toText())).hasSize(32);
  }

  @Test
  void create_everyCallCreatesANewToken() {
    assertThat(TraquityToken.create().toText()).isNotEqualTo(subject.toText());
  }

  @Test
  void matches_ownText_true() {
    assertThat(subject.matches(subject.toText())).isTrue();
  }

  @Test
  void matches_anotherText_false() {
    assertThat(subject.matches(subject.toText().substring(1))).isFalse();
    assertThat(subject.matches(subject.toText() + "A")).isFalse();
    assertThat(subject.matches("")).isFalse();
  }

  @Test
  void toString_doesNotRevealTheToken() {
    assertThat(subject.toString()).doesNotContain(subject.toText());
  }
}
