package de.as.traquity.thirdpartyaccess.thirdpartyapp;

import static jakarta.persistence.EnumType.STRING;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Enumerated;
import lombok.Data;

@Data
@Embeddable
class ThirdPartyAppPermissionEntity {

  @Column(nullable = false)
  @Enumerated(STRING)
  private Area area;

  @Column(nullable = false)
  @Enumerated(STRING)
  private Access access;
}
