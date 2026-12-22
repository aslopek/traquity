package de.as.traquity.portfolio;

import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;

interface PortfolioLogoRepository extends JpaRepository<PortfolioLogoEntity, Long> {

  @Transactional
  void deleteById(Long id);
}
