package de.as.traquity.portfolio;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import de.as.traquity.common.error.ConflictException;
import de.as.traquity.common.image.ImageService;
import de.as.traquity.configuration.ServerConfigurationService;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.orm.ObjectOptimisticLockingFailureException;

class PortfolioServiceTest {

  private PortfolioRepository portfolioRepository;
  private PortfolioServiceImpl subject;

  @BeforeEach
  void beforeEach() {
    portfolioRepository = mock(PortfolioRepository.class);
    subject = new PortfolioServiceImpl(mock(ImageService.class), mock(PortfolioLogoRepository.class), portfolioRepository,
        mock(PortfolioMapper.class), mock(ServerConfigurationService.class));
  }

  @Test
  void deletePortfolio_optimisticLockFails_conflict() {
    when(portfolioRepository.findById(1L)).thenReturn(Optional.of(mock(PortfolioEntity.class)));
    doThrow(mock(ObjectOptimisticLockingFailureException.class)).when(portfolioRepository).flush();

    assertThatThrownBy(() -> subject.deletePortfolio(1L)).isInstanceOf(ConflictException.class);
  }
}
