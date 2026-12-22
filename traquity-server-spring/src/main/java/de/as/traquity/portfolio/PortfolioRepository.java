package de.as.traquity.portfolio;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
interface PortfolioRepository extends JpaRepository<PortfolioEntity, Long> {

}
