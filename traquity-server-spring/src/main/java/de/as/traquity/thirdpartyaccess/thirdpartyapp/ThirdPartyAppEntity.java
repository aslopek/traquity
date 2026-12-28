package de.as.traquity.thirdpartyaccess.thirdpartyapp;

import static jakarta.persistence.FetchType.EAGER;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.OffsetDateTime;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Getter
@Setter
@Entity
@Table(name = "THIRD_PARTY_APP")
class ThirdPartyAppEntity {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @CreationTimestamp
  @Column(nullable = false, updatable = false)
  private OffsetDateTime createdAt;

  @UpdateTimestamp
  @Column(nullable = false)
  private OffsetDateTime updatedAt;

  @Version
  @Column(nullable = false)
  private Long version;

  @Column(nullable = false, unique = true)
  private String name;

  @Column(nullable = false, unique = true)
  private byte[] publicKey;

  @ElementCollection(fetch = EAGER)
  @CollectionTable(name = "THIRD_PARTY_APP_PERMISSION", joinColumns = @JoinColumn(name = "THIRD_PARTY_APP_ID"))
  private Set<ThirdPartyAppPermissionEntity> permissions;
}
