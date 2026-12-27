package de.as.traquity.portfolio.transaction;

import static de.as.traquity.common.pagination.PaginationUtils.getPageNumber;
import static de.as.traquity.common.pagination.PaginationUtils.getPageSize;

import de.as.traquity.common.authorization.CanReadTransactions;
import de.as.traquity.common.authorization.CanWriteTransactions;
import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.pagination.PageContainer;
import de.as.traquity.portfolio.transaction.api.controller.TransactionApiDelegate;
import de.as.traquity.portfolio.transaction.api.model.PaginatedTransactionReadDto;
import de.as.traquity.portfolio.transaction.api.model.SortOrderDto;
import de.as.traquity.portfolio.transaction.api.model.TransactionCreateDto;
import de.as.traquity.portfolio.transaction.api.model.TransactionReadDto;
import de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto;
import de.as.traquity.portfolio.transaction.api.model.TransactionUpdateDto;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

@Controller
@RequiredArgsConstructor
class TransactionController implements TransactionApiDelegate {

  private static final String TRANSACTION_URI_PATTERN = "/portfolios/%d/transactions/%d";

  private final TransactionMapper transactionMapper;
  private final TransactionService transactionService;

  @Override
  @CanWriteTransactions
  public ResponseEntity<TransactionReadDto> createTransaction(Long portfolioId, TransactionCreateDto transactionCreateDto) {
    Transaction transaction =
        transactionService.createTransaction(portfolioId, transactionMapper.fromCreateDto(transactionCreateDto));
    TransactionReadDto responseBody = transactionMapper.toDto(transaction);
    URI locationHeader =
        URI.create(String.format(TRANSACTION_URI_PATTERN, transaction.getPortfolioId(), transaction.getId()));
    return ResponseEntity.created(locationHeader).body(responseBody);
  }

  @Override
  @CanReadTransactions
  public ResponseEntity<TransactionReadDto> getTransaction(Long portfolioId, Long transactionId) {
    Transaction transaction = transactionService.getTransactions(portfolioId, transactionId);
    TransactionReadDto responseBody = transactionMapper.toDto(transaction);
    return ResponseEntity.ok(responseBody);
  }

  @Override
  @CanReadTransactions
  public ResponseEntity<PaginatedTransactionReadDto> getTransactions(Long portfolioId, Integer page, Integer pageSize,
                                                                     SortOrderDto order,
                                                                     List<TransactionTypeDto> transactionTypes,
                                                                     LocalDate startDate, LocalDate endDate,
                                                                     List<Long> securityIds) {
    if (transactionTypes != null && transactionTypes.isEmpty()) {
      throw new BadRequestException();
    }
    TransactionPageRequest pageRequest = new TransactionPageRequest();
    pageRequest.setPage(getPageNumber(page));
    pageRequest.setPageSize(getPageSize(pageSize));
    pageRequest.setPortfolioIds(Set.of(portfolioId));
    pageRequest.setTransactionTypes(transactionTypes == null ? null : Set.copyOf(transactionTypes));
    pageRequest.setOrder(order);
    pageRequest.setStartDate(startDate);
    pageRequest.setEndDate(endDate);
    pageRequest.setSecurityIds(securityIds == null ? null : Set.copyOf(securityIds));

    PageContainer<Transaction> transactions = transactionService.getTransactions(pageRequest);
    PaginatedTransactionReadDto responseBody = transactionMapper.toPageDto(transactions);
    return ResponseEntity.ok(responseBody);
  }

  @Override
  @CanWriteTransactions
  public ResponseEntity<TransactionReadDto> updateTransaction(Long portfolioId, Long transactionId,
                                                              TransactionUpdateDto transactionUpdateDto) {
    Transaction transaction = transactionMapper.fromUpdateDto(transactionUpdateDto);
    transaction.setPortfolioId(portfolioId);
    transaction.setId(transactionId);
    transaction = transactionService.updateTransaction(transaction);
    TransactionReadDto responseBody = transactionMapper.toDto(transaction);
    return ResponseEntity.ok(responseBody);
  }

  @Override
  @CanWriteTransactions
  public ResponseEntity<Void> deleteTransaction(Long portfolioId, Long transactionId) {
    transactionService.deleteTransaction(portfolioId, transactionId);
    return ResponseEntity.noContent().build();
  }
}
