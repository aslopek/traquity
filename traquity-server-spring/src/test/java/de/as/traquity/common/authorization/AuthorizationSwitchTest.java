package de.as.traquity.common.authorization;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.core.env.Environment;

class AuthorizationSwitchTest {

  private static final String PROPERTY = "traquity.security.authorization.enabled";

  private Environment environment;

  @BeforeEach
  void beforeEach() {
    environment = mock(Environment.class);
    when(environment.getProperty(PROPERTY)).thenReturn("false");
  }

  @Test
  void isOn_exactlyFalse_false() {
    assertThat(AuthorizationSwitch.isOn(environment)).isFalse();
  }

  @ParameterizedTest
  @NullSource
  @ValueSource(strings = {"true", "FALSE", "flase", "false ", "off", "no", "0", ""})
  void isOn_anythingElse_true(String value) {
    when(environment.getProperty(PROPERTY)).thenReturn(value);

    assertThat(AuthorizationSwitch.isOn(environment)).isTrue();
  }
}
