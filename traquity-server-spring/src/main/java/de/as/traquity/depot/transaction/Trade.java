package de.as.traquity.depot.transaction;

import de.as.traquity.depot.transaction.api.model.TransactionTypeDto;
import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * The security, date, depot, share count and gross value of a {@link TransactionTypeDto#BUY Buy} or {@link TransactionTypeDto#SELL Sell}.
 *
 * @param securityId            the security traded
 * @param date                  the date of the trade
 * @param depotId               the depot the trade belongs to
 * @param securityCountOriginal the number of shares as recorded on the statement, before any stock split was applied
 * @param grossValue            the gross value of the trade, in the depot's currency
 */
public record Trade(long securityId, LocalDate date, long depotId, BigDecimal securityCountOriginal, BigDecimal grossValue) { }
