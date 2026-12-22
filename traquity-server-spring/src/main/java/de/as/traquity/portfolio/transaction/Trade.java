package de.as.traquity.portfolio.transaction;

import de.as.traquity.portfolio.transaction.api.model.TransactionTypeDto;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * The security, date, portfolio, share count and gross value of a {@link TransactionTypeDto#BUY Buy} or {@link TransactionTypeDto#SELL
 * Sell}.
 *
 * @param securityId            the security traded
 * @param date                  the date of the trade
 * @param portfolioId               the portfolio the trade belongs to
 * @param securityCountOriginal the number of shares as recorded on the statement, before any stock split was applied
 * @param grossValue            the gross value of the trade, in the portfolio's currency
 */
public record Trade(long securityId, LocalDate date, long portfolioId, BigDecimal securityCountOriginal, BigDecimal grossValue) { }
