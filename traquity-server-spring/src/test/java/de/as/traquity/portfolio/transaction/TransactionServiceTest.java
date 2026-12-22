package de.as.traquity.portfolio.transaction;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static integration.Arithmetic.MATH_CONTEXT;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import de.as.traquity.common.error.ConflictException;
import de.as.traquity.portfolio.PortfolioService;
import jakarta.persistence.EntityManager;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.orm.ObjectOptimisticLockingFailureException;

class TransactionServiceTest {

  private TransactionRepository transactionRepository;
  private TransactionServiceImpl subject;

  @BeforeEach
  void beforeEach() {
    transactionRepository = mock(TransactionRepository.class);
    subject = new TransactionServiceImpl(mock(TransactionMapper.class), transactionRepository, mock(PortfolioService.class),
        MATH_CONTEXT, mock(EntityManager.class), mock(ApplicationEventPublisher.class));
  }

  @Test
  void deleteTransaction_optimisticLockFails_conflict() {
    when(transactionRepository.findByIdAndPortfolioId(2L, 1L)).thenReturn(Optional.of(mock(TransactionEntity.class)));
    doThrow(mock(ObjectOptimisticLockingFailureException.class)).when(transactionRepository).flush();

    assertThatThrownBy(() -> subject.deleteTransaction(1L, 2L)).isInstanceOf(ConflictException.class);
  }
}
