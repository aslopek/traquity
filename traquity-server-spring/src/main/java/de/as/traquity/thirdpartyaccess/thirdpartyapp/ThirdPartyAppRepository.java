package de.as.traquity.thirdpartyaccess.thirdpartyapp;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
interface ThirdPartyAppRepository extends JpaRepository<ThirdPartyAppEntity, Long> {

  boolean existsByNameIgnoreCaseOrPublicKey(String name, byte[] publicKey);
}
