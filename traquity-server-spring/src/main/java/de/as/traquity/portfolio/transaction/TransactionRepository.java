package de.as.traquity.portfolio.transaction;

import de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
interface TransactionRepository extends JpaRepository<TransactionEntity, Long> {

  boolean existsByIdAndPortfolioId(Long id, Long portfolioId);

  Optional<TransactionEntity> findByIdAndPortfolioId(Long id, Long portfolioId);

  List<TransactionEntity> findAllByPortfolioIdInAndTransactionTypeInOrderByDateAscTimeAscTransactionTypeAscIdAsc(
      Set<Long> portfolioIds, Set<TransactionTypeDto> types);

  List<TransactionEntity> findAllByPortfolioIdInAndSecurityIdInAndTransactionTypeInOrderByDateAscTimeAscTransactionTypeAscIdAsc(
      Set<Long> portfolioIds, Set<Long> securityIds, Set<TransactionTypeDto> types);

  Stream<TransactionEntity> streamAllByPortfolioIdInAndTransactionTypeInOrderByDateAscTimeAscTransactionTypeAscIdAsc(
      Set<Long> portfolioIds, Set<TransactionTypeDto> types);

  Stream<TransactionEntity> streamAllByPortfolioIdInAndTransactionTypeInAndSecurityIdInOrderByDateAscTimeAscTransactionTypeAscIdAsc(
      Set<Long> portfolioIds, Set<TransactionTypeDto> types, Set<Long> securityIds);

  List<TransactionEntity> findAllByPortfolioIdAndTransactionTypeAndDate(Long portfolioId, TransactionTypeDto type,
                                                                    LocalDate date);

  Page<TransactionEntity> findAll(Specification<TransactionEntity> specification, Pageable pageRequest);

  List<TransactionEntity> findAllBySecurityIdAndDateLessThan(Long securityId, LocalDate date);

  @Query("""
      SELECT new de.as.traquity.portfolio.transaction.Trade(t.securityId, t.date, t.portfolioId, t.securityCountOriginal, t.grossValue)
      FROM TransactionEntity t
      WHERE t.transactionType IN (BUY, SELL)
      AND cast(t.securityCountOriginal as Double) > 0
      AND (t.transactionType = SELL OR cast(t.grossValue as Double) <> 0)
      ORDER BY t.date, t.time, t.id
      """)
  Stream<Trade> findAllTradesExceptFreeBuys();

  @Query("""
      SELECT new de.as.traquity.portfolio.transaction.Trade(t.securityId, t.date, t.portfolioId, t.securityCountOriginal, t.grossValue)
      FROM TransactionEntity t
      WHERE t.transactionType IN (BUY, SELL)
      AND cast(t.securityCountOriginal as Double) > 0
      AND (t.transactionType = SELL OR cast(t.grossValue as Double) <> 0)
      AND t.securityId = :securityId
      AND t.date = :date
      ORDER BY t.time, t.id
      """)
  List<Trade> findTradesBySecurityIdAndDateExceptFreeBuys(@Param("securityId") long securityId, @Param("date") LocalDate date);
}
