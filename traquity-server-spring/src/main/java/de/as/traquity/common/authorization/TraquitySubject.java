package de.as.traquity.common.authorization;

import static lombok.AccessLevel.PACKAGE;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@RequiredArgsConstructor
public enum TraquitySubject {
  REGISTRATION_REQUEST("registration-request");

  @Getter(PACKAGE)
  private final String text;
}
