package de.as.traquity.portfolio.transaction;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.ConflictException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.common.pagination.PageContainer;
import de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.function.Consumer;

public interface TransactionService {

  Transaction createTransaction(Long portfolioId, Transaction transaction) throws BadRequestException, NotFoundException;

  Transaction getTransactions(Long portfolioId, Long transactionId) throws NotFoundException;

  List<Transaction> getTransactions(Set<Long> portfolioIds, Set<TransactionTypeDto> transactionTypes)
      throws BadRequestException;

  List<Transaction> getTransactions(Set<Long> portfolioIds, Set<Long> securityIds, Set<TransactionTypeDto> transactionTypes)
      throws BadRequestException;

  void forEachTransaction(Set<Long> portfolioIds, Set<Long> securityIds, Set<TransactionTypeDto> transactionTypes,
                          Consumer<Transaction> consumer) throws BadRequestException;

  PageContainer<Transaction> getTransactions(TransactionPageRequest request)
      throws BadRequestException, NotFoundException;

  List<Transaction> getTransactions(Long portfolioId, TransactionTypeDto transactionType, LocalDate date);

  default void foo() {TransactionTypeDto.BUY.toString();}

  /**
   * Hands each trade of all portfolios to {@code consumer}, oldest first: by date, then by time (no time first), then by ID. A trade is a
   * {@link TransactionTypeDto#BUY Buy} or {@link TransactionTypeDto#SELL Sell}  of more than zero shares.
   * {@link TransactionTypeDto#BUY Buys} with a gross value of zero are left out.
   *
   * @param consumer receives each trade
   */
  void forEachTradeExceptFreeBuys(Consumer<Trade> consumer);

  /**
   * Returns the trades of a security on a date, oldest first: by time (no time first), then by ID. A trade is a
   * {@link TransactionTypeDto#BUY Buy} or {@link TransactionTypeDto#SELL Sell} of more than zero shares.
   * {@link TransactionTypeDto#BUY Buys} with a gross value of zero are left out.
   *
   * @param securityId the security traded
   * @param date       the date of the trades
   * @return the trades
   */
  List<Trade> getTradesExceptFreeBuys(long securityId, LocalDate date);

  Transaction updateTransaction(Transaction transaction)
      throws BadRequestException, ConflictException, NotFoundException;

  void splitAdjustment(Long securityId, BigDecimal multiplier, LocalDate exDate);

  void deleteTransaction(Long portfolioId, Long transactionId) throws ConflictException, NotFoundException;
}
