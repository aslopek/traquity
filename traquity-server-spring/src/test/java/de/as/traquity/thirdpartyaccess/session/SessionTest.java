package de.as.traquity.thirdpartyaccess.session;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class SessionTest {

  @Test
  void toString_doesNotRevealTheToken() {
    assertThat(new Session(7, "some-token").toString()).isEqualTo("Session[thirdPartyAppId=7]");
  }
}
