package de.as.traquity.price.security.historical;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.ConflictException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.exchangerates.OutdatedExchangeRateException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.Map;
import java.util.Set;

public interface HistoricalSecurityPriceService {

  /**
   * Returns the price of a security for each day from {@code from} on. The days covered are {@code from} and each Monday to Friday after
   * it, through today, plus each day on or after {@code from} with a stored price (including weekends). A covered day takes the price
   * stored for it, or else the latest price stored before it, and has no price if neither exists. Each day's price is converted as an
   * amount of that day; a day whose price cannot be converted is left out.
   *
   * @param securityId the security whose prices to return
   * @param from       the first day to cover, {@code null} for the day of the oldest stored price
   * @param currency   the currency to return the prices in
   * @return the prices in {@code currency}
   */
  DailySecurityPrices getDailyPrices(long securityId, LocalDate from, String currency);

  /**
   * Returns the price of a security for each day from {@code from} on, like {@link #getDailyPrices(long, LocalDate, String)}, in the
   * currency of the security's latest stored price. The prices are all denoted in the currency of the latest stored price.
   *
   * @param securityId the security whose prices to return
   * @param from       the first day to cover, {@code null} for the day of the oldest stored price
   * @return the prices; without any, and with a {@code null} currency, if the security has no stored price
   */
  DailySecurityPrices getDailyPrices(long securityId, LocalDate from);

  /**
   * Returns the latest stored price of a security, converted to {@code currency} as an amount of its day. No interpolation: the price the
   * day it is stored for, which may be before today.
   *
   * @param securityId the security whose price to return
   * @param currency   the currency to return the price in
   * @return the latest stored price, in {@code currency}
   * @throws NotFoundException             when no price is stored for the security, or its latest price cannot be converted
   * @throws OutdatedExchangeRateException when the exchange rate used is outdated; it holds the converted price all the same
   */
  HistoricalSecurityPrice getLatestPrice(long securityId, String currency) throws NotFoundException, OutdatedExchangeRateException;

  /**
   * Summarizes the stored prices of several securities, converting the prices of all of them in one batch per currency pair. No day is
   * interpolated: every price keeps the day it is stored for.
   *
   * @param securityIds the securities to summarize
   * @param currency    the currency of every summary, {@code null} for the currency of each security's latest stored price
   * @param startDate   the first date of each summary's recent prices
   * @return the summaries by security ID; a security without a price stored in or convertible to the summary's currency has none
   */
  Map<Long, HistoricalSecurityPriceSummary> getPriceSummaries(Collection<Long> securityIds, String currency, LocalDate startDate);

  /**
   * Returns the latest stored price of each of several securities, converted to {@code currency} as an amount of its day. No day is
   * interpolated: each price keeps the day it is stored for, which may be before today.
   *
   * @param securityIds the securities whose prices to return
   * @param currency    the currency to return the prices in
   * @return the prices by security ID; a security without a stored price, or whose latest price cannot be converted, has none
   */
  Map<Long, HistoricalSecurityPrice> getLatestPrices(Set<Long> securityIds, String currency);

  /**
   * Adjusts the stored prices of a security to a stock split by dividing each price stored before {@code exDate} by {@code multiplier}.
   *
   * @param securityId the security that was split
   * @param multiplier the number of new shares per old share
   * @param exDate     the first day the security trades at the split price
   */
  void splitAdjustment(Long securityId, BigDecimal multiplier, LocalDate exDate);

  /**
   * Returns the configuration for fetching the prices of a security from a data source. For a data source that identifies securities by
   * ISIN, its external security ID is the security's ISIN.
   *
   * @param securityId the security whose configuration to return
   * @return the configuration
   * @throws NotFoundException when the security has no configuration
   */
  HistoricalSecurityPriceConfig getConfig(long securityId) throws NotFoundException;

  /**
   * Stores a new configuration for fetching the prices of a security from a data source. If {@code config} is active, the prices are
   * fetched from the data source and stored right away. A failed fetch leaves the configuration stored, without prices from the data
   * source. For a data source that identifies securities by ISIN, the given external security ID is dropped, and the returned configuration
   * has the security's ISIN in its place.
   *
   * @param config the configuration to store
   * @return the stored configuration
   * @throws BadRequestException when the data source or the security does not exist, or {@code config} has no external security ID for a
   *     data source that needs one
   * @throws ConflictException   when the security already has a configuration
   */
  HistoricalSecurityPriceConfig createConfig(HistoricalSecurityPriceConfig config)
      throws BadRequestException, ConflictException, NotFoundException;

  /**
   * Replaces the configuration for fetching the prices of a security from a data source. With {@code removeExistingPrices}, the security's
   * prices from data sources are deleted, and if {@code config} is active, its prices are fetched from the data source and stored right
   * away. A failed fetch leaves the configuration replaced, without prices from data sources. Without {@code removeExistingPrices}, no
   * prices are deleted or fetched. For a data source that identifies securities by ISIN, the given external security ID is dropped, and the
   * returned configuration has the security's ISIN in its place.
   * <p>
   * Prices derived from transactions are not deleted, even if {@code removeExistingPrices == true}. However, if the new data source
   * provides prices for days on which transaction-derived prices already exist, the derived prices will be replaced by those from the data
   * source.
   *
   * @param config               the new configuration, with the version of the one it replaces
   * @param removeExistingPrices whether to replace the security's prices from data sources with the ones {@code config} delivers
   * @return the stored configuration
   * @throws BadRequestException when the data source does not exist, or {@code config} has no external security ID for a data source that
   *     needs one
   * @throws ConflictException   when {@code config}'s version is not the stored one
   * @throws NotFoundException   when the security has no configuration
   */
  HistoricalSecurityPriceConfig updateConfig(HistoricalSecurityPriceConfig config, boolean removeExistingPrices)
      throws BadRequestException, ConflictException, NotFoundException;
}
