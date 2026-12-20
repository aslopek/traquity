package de.as.traquity.price.security.historical;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.NavigableMap;

/**
 * The prices of a security for a run of days, all in one currency.
 *
 * @param currency the currency of every price
 * @param prices   the price of each day, by date
 */
public record DailySecurityPrices(String currency, NavigableMap<LocalDate, BigDecimal> prices) {}
