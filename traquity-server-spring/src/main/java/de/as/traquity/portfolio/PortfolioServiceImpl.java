package de.as.traquity.portfolio;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.ConflictException;
import de.as.traquity.common.error.InternalServerErrorException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.common.image.ImageService;
import de.as.traquity.configuration.ServerConfigurationService;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
class PortfolioServiceImpl implements PortfolioService {

  private final ImageService imageService;
  private final PortfolioLogoRepository portfolioLogoRepository;
  private final PortfolioRepository portfolioRepository;
  private final PortfolioMapper portfolioMapper;
  private final ServerConfigurationService serverConfigurationService;

  @Override
  public Portfolio createPortfolio(String name, String currency) throws BadRequestException, ConflictException {
    PortfolioEntity portfolioEntity = new PortfolioEntity();
    portfolioEntity.setName(name);
    portfolioEntity.setCurrency(currency);
    processPortfolio(portfolioEntity);
    portfolioEntity = persist(portfolioEntity);
    return portfolioMapper.fromEntity(portfolioEntity);
  }

  @Override
  public List<Portfolio> getPortfolios() {
    List<PortfolioEntity> portfolios = portfolioRepository.findAll();
    return portfolios.stream().map(portfolioMapper::fromEntity).toList();
  }

  @Override
  public boolean portfolioExists(long portfolioId) {
    return portfolioRepository.existsById(portfolioId);
  }

  @Override
  public Portfolio getPortfolio(Long id) throws NotFoundException {
    PortfolioEntity portfolioEntity = portfolioRepository.findById(id).orElseThrow(NotFoundException::new);
    return portfolioMapper.fromEntity(portfolioEntity);
  }


  @Override
  @Transactional
  public Portfolio updatePortfolio(Long id, String name, String currency, Long version) throws BadRequestException,
      NotFoundException, ConflictException {
    PortfolioEntity existing = portfolioRepository.findById(id).orElseThrow(NotFoundException::new);
    if (!existing.getVersion().equals(version)) {
      throw new ConflictException();
    }
    if (!existing.getCurrency().equals(currency)) {
      throw new BadRequestException();
    }
    PortfolioEntity portfolioEntity = new PortfolioEntity();
    portfolioEntity.setId(id);
    portfolioEntity.setName(name);
    portfolioEntity.setCurrency(currency);
    portfolioEntity.setVersion(version);
    processPortfolio(portfolioEntity);

    portfolioEntity = persist(portfolioEntity);
    return portfolioMapper.fromEntity(portfolioEntity);
  }

  @Override
  @Transactional
  public void deletePortfolio(Long id) throws ConflictException, NotFoundException {
    PortfolioEntity entity = portfolioRepository.findById(id).orElseThrow(NotFoundException::new);
    try {
      portfolioRepository.delete(entity);
      portfolioRepository.flush();
    } catch (ObjectOptimisticLockingFailureException e) {
      throw new ConflictException();
    }
  }

  @Override
  public boolean portfoliosHaveSameCurrency(Set<Long> portfolioIds) throws NotFoundException {
    List<PortfolioEntity> portfolios = portfolioRepository.findAllById(portfolioIds);
    if (portfolios.size() < portfolioIds.size()) {
      throw new NotFoundException();
    }
    Set<String> currencies = portfolios.stream().map(PortfolioEntity::getCurrency).collect(Collectors.toSet());
    return currencies.size() <= 1;
  }

  @Override
  public boolean hasLogo(Long portfolioId) {
    return portfolioLogoRepository.existsById(portfolioId);
  }

  @Override
  public Resource getLogo(Long portfolioId) throws NotFoundException {
    Optional<PortfolioLogoEntity> optionalLogo = portfolioLogoRepository.findById(portfolioId);
    if (optionalLogo.isEmpty()) {
      throw new NotFoundException();
    }
    return new ByteArrayResource(optionalLogo.get().getLogo());
  }

  @Override
  public void setLogo(Long portfolioId, Resource logo) throws BadRequestException, NotFoundException {
    if (!portfolioRepository.existsById(portfolioId)) {
      throw new NotFoundException();
    }

    byte[] pngBytes;

    try {
      pngBytes = logo.getInputStream().readAllBytes();
    } catch (IOException e) {
      throw new BadRequestException();
    }

    if (!imageService.isPng(pngBytes)) {
      throw new BadRequestException();
    }

    pngBytes = imageService.scaleImage(pngBytes);
    PortfolioLogoEntity logoEntity = portfolioLogoRepository.findById(portfolioId).orElseGet(PortfolioLogoEntity::new);
    logoEntity.setId(portfolioId);
    logoEntity.setLogo(pngBytes);
    portfolioLogoRepository.saveAndFlush(logoEntity);
  }

  @Override
  public void deleteLogo(Long portfolioId) {
    try {
      portfolioLogoRepository.deleteById(portfolioId);
    } catch (EmptyResultDataAccessException e) {
    }
  }

  private void processPortfolio(PortfolioEntity portfolio) throws BadRequestException {
    if (portfolio.getName() == null || portfolio.getName().isBlank()) {
      throw new BadRequestException();
    }
    portfolio.setName(portfolio.getName().trim());

    Set<String> supportedCurrencies = serverConfigurationService.getSupportedCurrencies();
    if (!supportedCurrencies.contains(portfolio.getCurrency())) {
      throw new BadRequestException();
    }
  }

  private PortfolioEntity persist(PortfolioEntity portfolio) throws ConflictException, InternalServerErrorException {
    PortfolioEntity saved;
    try {
      saved = portfolioRepository.saveAndFlush(portfolio);
    } catch (ObjectOptimisticLockingFailureException | DataIntegrityViolationException e) {
      throw new ConflictException();
    } catch (Exception e) {
      log.error("{}: {}", e.getClass().getName(), e.getMessage());
      throw new InternalServerErrorException();
    }
    return saved;
  }
}
