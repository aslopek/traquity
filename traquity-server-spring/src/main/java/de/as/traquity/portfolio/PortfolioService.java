package de.as.traquity.portfolio;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.ConflictException;
import de.as.traquity.common.error.NotFoundException;
import java.util.List;
import java.util.Set;
import org.springframework.core.io.Resource;

public interface PortfolioService {

  Portfolio createPortfolio(String name, String currency) throws BadRequestException, ConflictException;

  List<Portfolio> getPortfolios();

  boolean portfolioExists(long portfolioId);

  Portfolio getPortfolio(Long id) throws NotFoundException;

  Portfolio updatePortfolio(Long id, String name, String currency, Long version)
      throws BadRequestException, NotFoundException, ConflictException;

  void deletePortfolio(Long id) throws ConflictException, NotFoundException;

  boolean portfoliosHaveSameCurrency(Set<Long> portfolioIds) throws NotFoundException;

  boolean hasLogo(Long portfolioId);

  Resource getLogo(Long portfolioId) throws NotFoundException;

  void setLogo(Long portfolioId, Resource logo) throws BadRequestException, NotFoundException;

  void deleteLogo(Long portfolioId);
}
