package de.as.traquity.price.security.historical;

import static de.as.traquity.common.util.SecurityIdKeying.ISIN;
import static de.as.traquity.price.security.historical.api.model.DateFormatDto.TIMESTAMP_MILLISECONDS;
import static de.as.traquity.price.security.historical.api.model.DateFormatDto.TIMESTAMP_SECONDS;
import static java.lang.Double.parseDouble;
import static java.time.DayOfWeek.SATURDAY;
import static java.time.DayOfWeek.SUNDAY;
import static java.time.LocalDate.EPOCH;
import static java.time.ZoneOffset.UTC;
import static java.time.temporal.ChronoUnit.DAYS;
import static java.util.Collections.emptyNavigableMap;
import static java.util.Collections.unmodifiableNavigableMap;
import static java.util.function.Function.identity;
import static org.springframework.http.HttpMethod.GET;

import com.jayway.jsonpath.DocumentContext;
import com.jayway.jsonpath.JsonPath;
import de.as.traquity.common.arithmetic.BigDecimalParser;
import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.ConflictException;
import de.as.traquity.common.error.InternalServerErrorException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.common.util.FormattedValue;
import de.as.traquity.common.util.SecurityIdKeying;
import de.as.traquity.common.util.ValueFormatService;
import de.as.traquity.exchangerates.CurrencyConversionRequest;
import de.as.traquity.exchangerates.ExchangeRateService;
import de.as.traquity.price.security.historical.datasource.HistoricalSecurityPriceDataSource;
import de.as.traquity.price.security.historical.datasource.HistoricalSecurityPriceDataSourceService;
import de.as.traquity.price.security.historical.datasource.HistoricalSecurityPriceMarketCloseTime;
import de.as.traquity.security.SecurityIsinService;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.Iterator;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.NavigableMap;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

@Slf4j
@Service
@RequiredArgsConstructor
class HistoricalSecurityPriceServiceImpl implements HistoricalSecurityPriceService {

  private final HistoricalSecurityPriceMapper priceMapper;
  private final HistoricalSecurityPriceConfigMapper configMapper;
  private final HistoricalSecurityPriceRepository priceRepository;
  private final HistoricalSecurityPriceConfigRepository configRepository;
  private final ExchangeRateService exchangeRateService;
  private final HistoricalSecurityPriceDataSourceService dataSourceService;
  private final ValueFormatService valueFormatService;
  private final SecurityIsinService securityIsinService;
  private final RestTemplate restTemplate;
  private final MathContext mathContext;
  private final Clock clock;
  private final BigDecimalParser bigDecimalParser = new BigDecimalParser();

  @Override
  public DailySecurityPrices getDailyPrices(long securityId, LocalDate from) {
    Optional<HistoricalSecurityPriceEntity> latestPrice = priceRepository.findFirstBySecurityIdOrderByDateDesc(securityId);
    if (latestPrice.isEmpty()) {
      return new DailySecurityPrices(null, emptyNavigableMap());
    }
    return getDailyPrices(securityId, from, latestPrice.get().getCurrency());
  }

  @Override
  public DailySecurityPrices getDailyPrices(long securityId, LocalDate from, String currency) {
    List<HistoricalSecurityPrice> storedPrices = findPrices(securityId, from);
    NavigableMap<LocalDate, BigDecimal> prices = new TreeMap<>();

    if (from != null || !storedPrices.isEmpty()) {
      LocalDate firstDay = from != null ? from : storedPrices.getFirst().getDate();
      HistoricalSecurityPrice earlierPrice = priceRepository.findFirstBySecurityIdAndDateLessThanOrderByDateDesc(securityId, firstDay)
          .map(priceMapper::fromEntity)
          .orElse(null);
      convert(coverDays(firstDay, earlierPrice, storedPrices), currency).forEach(price -> prices.put(price.getDate(), price.getPrice()));
    }

    return new DailySecurityPrices(currency, unmodifiableNavigableMap(prices));
  }

  /**
   * Lays prices out over days: {@code firstDay} and each Monday to Friday after it, through today, take the price stored for them, or
   * else the latest price stored before them. Every stored price stays on its own day.
   *
   * @param firstDay     the first day to cover
   * @param earlierPrice the latest price stored before {@code firstDay}, {@code null} if there is none
   * @param storedPrices the prices stored from {@code firstDay} on, ordered by date
   * @return one price per covered day that has one, ordered by date and dated to the day it covers
   */
  private List<HistoricalSecurityPrice> coverDays(LocalDate firstDay, HistoricalSecurityPrice earlierPrice,
                                                  List<HistoricalSecurityPrice> storedPrices) {
    LocalDate today = LocalDate.now(clock);
    List<HistoricalSecurityPrice> days = new ArrayList<>();
    HistoricalSecurityPrice inEffect = earlierPrice;
    int next = 0;

    for (LocalDate day = firstDay; !day.isAfter(today); day = day.plusDays(1)) {
      if (next < storedPrices.size() && storedPrices.get(next).getDate().equals(day)) {
        // a price is stored for the day: take it, on any day of the week, and keep it in effect for the days after
        inEffect = storedPrices.get(next++);
        days.add(inEffect);
      } else if (inEffect != null && (day.equals(firstDay) || !isWeekend(day))) {
        // no price stored for the day: the first day or a Monday to Friday takes the price in effect, if any; a weekend day stays empty
        days.add(priceMapper.copyFor(inEffect, day));
      }
    }

    days.addAll(storedPrices.subList(next, storedPrices.size()));
    return days;
  }

  private static boolean isWeekend(LocalDate day) {
    return day.getDayOfWeek() == SATURDAY || day.getDayOfWeek() == SUNDAY;
  }

  /** Returns the prices from {@code startDate} on as stored, ordered by date, each in its own currency. */
  private List<HistoricalSecurityPrice> findPrices(long securityId, LocalDate startDate) {
    LocalDate date = startDate != null ? startDate : EPOCH;
    List<HistoricalSecurityPriceEntity> prices =
        priceRepository.findAllBySecurityIdAndDateGreaterThanEqualOrderByDateAsc(securityId, date);
    return prices.stream().map(priceMapper::fromEntity).toList();
  }

  /**
   * Converts every price not yet in {@code currency} in place and returns the prices now in {@code currency}. A price that cannot be
   * converted is left out.
   *
   * @param prices   the prices to convert, each in its own currency
   * @param currency the currency to convert to
   * @return the prices now in {@code currency}, in the order of {@code prices}
   */
  private List<HistoricalSecurityPrice> convert(List<HistoricalSecurityPrice> prices, String currency) {
    // group by source currency and convert each group in one batch call
    Map<String, List<HistoricalSecurityPrice>> pricesToConvertByCurrency = prices.stream()
        .filter(price -> !price.getCurrency().equals(currency))
        .collect(Collectors.groupingBy(HistoricalSecurityPrice::getCurrency));

    pricesToConvertByCurrency.forEach((sourceCurrency, pricesToConvert) -> {
      List<CurrencyConversionRequest> conversionRequests = pricesToConvert.stream()
          .map(price -> new CurrencyConversionRequest(price.getPrice(), price.getDate()))
          .toList();
      List<BigDecimal> converted = exchangeRateService.convertBestEffort(conversionRequests, sourceCurrency, currency);
      for (int i = 0; i < pricesToConvert.size(); i++) {
        if (converted.get(i) != null) {
          pricesToConvert.get(i).setPrice(converted.get(i));
          pricesToConvert.get(i).setCurrency(currency);
        }
      }
    });

    // a price that could not be converted is still in its source currency
    return prices.stream().filter(price -> price.getCurrency().equals(currency)).toList();
  }

  @Override
  public HistoricalSecurityPrice getLatestPrice(long securityId, String currency) throws NotFoundException {
    Optional<HistoricalSecurityPriceEntity> latestPrice =
        priceRepository.findFirstBySecurityIdOrderByDateDesc(securityId);
    if (latestPrice.isEmpty()) {
      throw new NotFoundException();
    }
    HistoricalSecurityPrice price = priceMapper.fromEntity(latestPrice.get());
    if (!price.getCurrency().equals(currency)) {
      CurrencyConversionRequest conversionRequest = new CurrencyConversionRequest(price.getPrice(), price.getDate());
      BigDecimal converted = exchangeRateService.convert(List.of(conversionRequest), price.getCurrency(), currency).getFirst();
      price.setPrice(converted);
      price.setCurrency(currency);
    }
    return price;
  }

  @Override
  @Transactional(readOnly = true)
  public Map<Long, HistoricalSecurityPriceSummary> getPriceSummaries(Collection<Long> securityIds, String currency,
                                                                     LocalDate startDate) {
    List<UnconvertedSummary> unconvertedSummaries = new ArrayList<>(securityIds.size());
    Map<String, List<HistoricalSecurityPrice>> pricesBySummaryCurrency = new HashMap<>();

    for (long securityId : securityIds) {
      Optional<HistoricalSecurityPriceEntity> latestPrice = priceRepository.findFirstBySecurityIdOrderByDateDesc(securityId);
      Optional<HistoricalSecurityPriceEntity> oldestPrice = priceRepository.findFirstBySecurityIdOrderByDateAsc(securityId);
      if (latestPrice.isEmpty() || oldestPrice.isEmpty()) {
        continue;
      }

      HistoricalSecurityPriceSummary summary = new HistoricalSecurityPriceSummary();
      summary.setLatestPrice(priceMapper.fromEntity(latestPrice.get()));
      summary.setOldestPrice(priceMapper.fromEntity(oldestPrice.get()));
      summary.setRecentPrices(findPrices(securityId, startDate));

      String summaryCurrency = currency == null ? summary.getLatestPrice().getCurrency() : currency;
      List<HistoricalSecurityPrice> prices = pricesBySummaryCurrency.computeIfAbsent(summaryCurrency, c -> new ArrayList<>());
      prices.add(summary.getLatestPrice());
      prices.add(summary.getOldestPrice());
      prices.addAll(summary.getRecentPrices());
      unconvertedSummaries.add(new UnconvertedSummary(securityId, summaryCurrency, summary));
    }

    pricesBySummaryCurrency.forEach((summaryCurrency, prices) -> convert(prices, summaryCurrency));

    Map<Long, HistoricalSecurityPriceSummary> summaries = new HashMap<>();
    for (UnconvertedSummary unconverted : unconvertedSummaries) {
      try {
        summaries.put(unconverted.securityId(), completeConverted(unconverted));
      } catch (NotFoundException e) {
        // no price of this security is stored in or convertible to the summary's currency
      }
    }
    return summaries;
  }

  /**
   * Completes a summary after its prices went through the conversion to its currency: a latest or oldest price that did not convert is
   * replaced by the latest or oldest price stored in or convertible to that currency, and the recent prices that did not convert are
   * left out.
   *
   * @param unconverted the summary whose prices went through the conversion
   * @return the completed summary
   * @throws NotFoundException when no price of the security is stored in or convertible to the summary's currency
   */
  private HistoricalSecurityPriceSummary completeConverted(UnconvertedSummary unconverted) throws NotFoundException {
    HistoricalSecurityPriceSummary summary = unconverted.summary();
    String currency = unconverted.currency();
    if (!summary.getLatestPrice().getCurrency().equals(currency)) {
      summary.setLatestPrice(findLatestConvertiblePrice(unconverted.securityId(), currency));
    }
    if (!summary.getOldestPrice().getCurrency().equals(currency)) {
      summary.setOldestPrice(findOldestConvertiblePrice(unconverted.securityId(), currency));
    }
    summary.setRecentPrices(summary.getRecentPrices().stream().filter(price -> price.getCurrency().equals(currency)).toList());
    return summary;
  }

  /** A summary of the prices of a security as stored, to be converted to {@code currency}. */
  private record UnconvertedSummary(long securityId, String currency, HistoricalSecurityPriceSummary summary) {
  }

  /**
   * Finds the latest price of a security that is stored in {@code currency} or can be converted to it. Must run inside a transaction,
   * since it streams the prices.
   *
   * @param securityId the security to look up
   * @param currency   the currency in which the price shall be returned
   * @return the latest qualifying price, denoted in {@code currency}
   * @throws NotFoundException when no stored price qualifies
   */
  private HistoricalSecurityPrice findLatestConvertiblePrice(long securityId, String currency) throws NotFoundException {
    try (Stream<HistoricalSecurityPriceEntity> prices = priceRepository.findAllBySecurityIdOrderByDateDesc(securityId)) {
      return findFirstConvertible(prices, currency);
    }
  }

  /**
   * Finds the oldest price of a security that is stored in {@code currency} or can be converted to it. Must run inside a transaction,
   * since it streams the prices.
   *
   * @param securityId the security to look up
   * @param currency   the currency in which the price shall be returned
   * @return the oldest qualifying price, denoted in {@code currency}
   * @throws NotFoundException when no stored price qualifies
   */
  private HistoricalSecurityPrice findOldestConvertiblePrice(long securityId, String currency) throws NotFoundException {
    try (Stream<HistoricalSecurityPriceEntity> prices = priceRepository.findAllBySecurityIdOrderByDateAsc(securityId)) {
      return findFirstConvertible(prices, currency);
    }
  }

  /**
   * Returns the first of {@code prices} that is stored in {@code currency} or can be converted to it, denoted in {@code currency}.
   *
   * @param prices   the prices to search, in the order to search them
   * @param currency the currency the price is denoted in
   * @return the first qualifying price, denoted in {@code currency}
   * @throws NotFoundException when no price qualifies
   */
  private HistoricalSecurityPrice findFirstConvertible(Stream<HistoricalSecurityPriceEntity> prices, String currency)
      throws NotFoundException {
    Map<String, LocalDate> earliestConversionDates = new HashMap<>();
    for (Iterator<HistoricalSecurityPriceEntity> it = prices.iterator(); it.hasNext(); ) {
      HistoricalSecurityPrice price = priceMapper.fromEntity(it.next());
      if (price.getCurrency().equals(currency)) {
        return price;
      }
      LocalDate earliest = earliestConversionDates.computeIfAbsent(price.getCurrency(), c -> earliestConversionDate(c, currency));
      if (price.getDate().isBefore(earliest)) {
        continue;
      }
      BigDecimal converted = exchangeRateService
          .convertBestEffort(List.of(new CurrencyConversionRequest(price.getPrice(), price.getDate())), price.getCurrency(), currency)
          .getFirst();
      price.setPrice(converted);
      price.setCurrency(currency);
      return price;
    }
    throw new NotFoundException();
  }

  private LocalDate earliestConversionDate(String sourceCurrency, String currency) {
    try {
      return exchangeRateService.getEarliestConversionDate(sourceCurrency, currency);
    } catch (NotFoundException e) {
      return LocalDate.MAX;
    }
  }

  @Override
  public Map<Long, HistoricalSecurityPrice> getLatestPrices(Set<Long> securityIds, String currency) {
    if (securityIds.isEmpty()) {
      return Map.of();
    }

    Map<Long, HistoricalSecurityPrice> latestPriceBySecurityId = new HashMap<>();
    for (HistoricalSecurityPriceEntity entity : priceRepository.findLatestBySecurityIdIn(securityIds)) {
      latestPriceBySecurityId.put(entity.getSecurityId(), priceMapper.fromEntity(entity));
    }

    // group by source currency and convert each group in one batch call
    Map<String, List<HistoricalSecurityPrice>> pricesToConvertByCurrency = latestPriceBySecurityId.values().stream()
        .filter(price -> !price.getCurrency().equals(currency))
        .collect(Collectors.groupingBy(HistoricalSecurityPrice::getCurrency));

    pricesToConvertByCurrency.forEach((sourceCurrency, pricesToConvert) ->
        convertLatestPrices(latestPriceBySecurityId, pricesToConvert, sourceCurrency, currency));

    return latestPriceBySecurityId;
  }

  @Override
  public void splitAdjustment(Long securityId, BigDecimal multiplier, LocalDate exDate) {
    priceRepository.findAllBySecurityIdAndDateLessThanOrderByDateDesc(securityId, exDate).forEach(price -> {
      BigDecimal adjustedPrice = price.getPrice().divide(multiplier, mathContext);
      price.setPrice(adjustedPrice);
      priceRepository.save(price);
    });
    priceRepository.flush();
  }

  /** Stores a price without data source link, unless its date holds a price linked to a data source. */
  void storeTradePrice(HistoricalSecurityPrice price) {
    HistoricalSecurityPriceEntity entity = priceRepository.findBySecurityIdAndDate(price.getSecurityId(), price.getDate())
        .orElseGet(HistoricalSecurityPriceEntity::new);
    if (entity.getDataSourceId() == null) {
      priceMapper.copyInto(price, entity);
      priceRepository.saveAndFlush(entity);
    }
  }

  /** Removes the price of a date, unless it is linked to a data source. */
  void removeTradePrice(long securityId, LocalDate date) {
    priceRepository.deleteBySecurityIdAndDateAndDataSourceIdIsNull(securityId, date);
  }

  Set<LocalDate> getDatesWithoutPrice(long securityId, Set<LocalDate> dates) {
    Set<LocalDate> pricedDates = priceRepository.findAllBySecurityIdAndDateIn(securityId, dates).stream()
        .map(HistoricalSecurityPriceEntity::getDate)
        .collect(Collectors.toSet());

    return dates.stream()
        .filter(date -> !pricedDates.contains(date))
        .collect(Collectors.toSet());
  }

  @Override
  public HistoricalSecurityPriceConfig getConfig(long securityId) throws NotFoundException {
    HistoricalSecurityPriceConfigEntity entity =
        configRepository.findBySecurityId(securityId).orElseThrow(NotFoundException::new);
    HistoricalSecurityPriceConfig config = configMapper.fromEntity(entity);
    HistoricalSecurityPriceDataSource dataSource = dataSourceService.getDataSource(config.getDataSourceId());
    return withReportedIdentifier(config, keyingOf(dataSource));
  }

  @Override
  public HistoricalSecurityPriceConfig createConfig(HistoricalSecurityPriceConfig config)
      throws BadRequestException, ConflictException, NotFoundException {
    // conflicts must be detected separately, or they would be mapped to the generic 400 BAD REQUEST code further down
    if (configRepository.findBySecurityId(config.getSecurityId()).isPresent()) {
      throw new ConflictException();
    }

    SecurityIdKeying keying = classifyAndNormalize(config);
    HistoricalSecurityPriceConfigEntity saved;
    try {
      saved = configRepository.saveAndFlush(configMapper.toEntity(config));
    } catch (DataIntegrityViolationException e) {
      throw new BadRequestException();
    }

    if (config.isActive()) {
      tryUpdatePrices(config.getSecurityId());
    }

    return withReportedIdentifier(configMapper.fromEntity(saved), keying);
  }

  @Override
  public HistoricalSecurityPriceConfig updateConfig(HistoricalSecurityPriceConfig config, boolean removeExistingPrices)
      throws BadRequestException, ConflictException, NotFoundException {
    HistoricalSecurityPriceConfigEntity fromDb =
        configRepository.findBySecurityId(config.getSecurityId()).orElseThrow(NotFoundException::new);

    SecurityIdKeying keying = classifyAndNormalize(config);
    HistoricalSecurityPriceConfigEntity updatedValues = configMapper.toEntity(config);
    updatedValues.setId(fromDb.getId());

    HistoricalSecurityPriceConfigEntity saved;
    try {
      saved = configRepository.saveAndFlush(updatedValues);
    } catch (ObjectOptimisticLockingFailureException e) {
      throw new ConflictException();
    } catch (DataIntegrityViolationException e) {
      throw new BadRequestException();
    }

    if (removeExistingPrices) {
      deletePrices(config.getSecurityId());

      if (config.isActive()) {
        tryUpdatePrices(config.getSecurityId());
      }
    }

    return withReportedIdentifier(configMapper.fromEntity(saved), keying);
  }

  void tryUpdatePrices(long securityId) {
    try {
      updatePrices(securityId);
    } catch (RuntimeException e) {
      log.warn("Failed to fetch historical prices for security {}", securityId, e);
    }
  }

  Collection<Long> getActiveConfigSecurityIds() {
    return configRepository.findAllByActiveIsTrue().stream().map(HistoricalSecurityPriceConfigEntity::getSecurityId).toList();
  }

  private void deletePrices(long securityId) {
    priceRepository.deleteAllBySecurityIdAndDataSourceIdIsNotNull(securityId);
  }

  private void updatePrices(long securityId) throws InternalServerErrorException, NotFoundException {
    HistoricalSecurityPriceConfigEntity config = configRepository.findBySecurityId(securityId).orElseThrow(NotFoundException::new);
    HistoricalSecurityPriceDataSource dataSource = dataSourceService.getDataSource(config.getDataSourceId());
    String reportedIdentifier = reportedIdentifier(securityId, keyingOf(dataSource), config.getExternalSecurityId());
    Optional<HistoricalSecurityPriceEntity> latestPrice =
        priceRepository.findFirstBySecurityIdAndDataSourceIdOrderByDateDesc(securityId, config.getDataSourceId());
    LocalDate today = LocalDate.now(clock);
    Long missingDays = null;
    if (latestPrice.isPresent()) {
      LocalDate latestPriceDate = latestPrice.get().getDate();
      missingDays = DAYS.between(latestPriceDate, today);
      if (missingDays <= 0) {
        return;
      }
    }

    Map<Integer, String> urlPatterns = dataSource.getUrlPatterns();
    List<Integer> sortedKeys = new ArrayList<>(urlPatterns.keySet().stream().toList());
    List<Integer> keysToCall = new ArrayList<>(sortedKeys.size());
    sortedKeys.sort(Integer::compareTo);

    if (missingDays == null) {
      keysToCall = sortedKeys;
    } else {
      for (int key : sortedKeys) {
        keysToCall.add(key);
        if (key >= missingDays) {
          break;
        }
      }
    }

    List<HistoricalSecurityPrice> response;
    Map<LocalDate, HistoricalSecurityPrice> newPrices = new HashMap<>();
    for (int key : keysToCall) {
      response = loadPricesFromDataSource(urlPatterns.get(key), securityId, reportedIdentifier, dataSource);
      for (HistoricalSecurityPrice price : response) {
        if (!newPrices.containsKey(price.getDate())) {
          newPrices.put(price.getDate(), price);
        }
      }
    }

    Map<LocalDate, HistoricalSecurityPriceEntity> stored = priceRepository.findAllBySecurityIdAndDateIn(securityId, newPrices.keySet())
        .stream().collect(Collectors.toMap(HistoricalSecurityPriceEntity::getDate, identity()));
    List<HistoricalSecurityPriceEntity> entities = newPrices.values().stream()
        .filter(e -> acceptDate(e.getDate(), dataSource))
        .filter(e -> latestPrice.isEmpty() || e.getDate().isAfter(latestPrice.get().getDate()) || isTradePrice(stored.get(e.getDate())))
        .map(e -> mergeInto(stored.get(e.getDate()), e))
        .toList();
    priceRepository.saveAll(entities);
    priceRepository.flush();
  }

  private boolean isTradePrice(HistoricalSecurityPriceEntity stored) {
    return stored != null && stored.getDataSourceId() == null;
  }

  private HistoricalSecurityPriceEntity mergeInto(HistoricalSecurityPriceEntity stored, HistoricalSecurityPrice price) {
    HistoricalSecurityPriceEntity entity = stored == null ? new HistoricalSecurityPriceEntity() : stored;
    priceMapper.copyInto(price, entity);
    return entity;
  }

  private SecurityIdKeying classifyAndNormalize(HistoricalSecurityPriceConfig config) throws BadRequestException {
    HistoricalSecurityPriceDataSource dataSource;
    try {
      dataSource = dataSourceService.getDataSource(config.getDataSourceId());
    } catch (NotFoundException e) {
      throw new BadRequestException();
    }

    SecurityIdKeying keying = keyingOf(dataSource);
    if (keying == ISIN) {
      config.setExternalSecurityId(null);
    } else if (config.getExternalSecurityId() == null || config.getExternalSecurityId().isBlank()) {
      throw new BadRequestException();
    }
    return keying;
  }

  private SecurityIdKeying keyingOf(HistoricalSecurityPriceDataSource dataSource) {
    return valueFormatService.keyingOf(dataSource.getUrlPatterns().values(), dataSource.getRequestHeaders().values());
  }

  private HistoricalSecurityPriceConfig withReportedIdentifier(HistoricalSecurityPriceConfig config, SecurityIdKeying keying)
      throws NotFoundException {
    config.setExternalSecurityId(reportedIdentifier(config.getSecurityId(), keying, config.getExternalSecurityId()));
    return config;
  }

  private String reportedIdentifier(long securityId, SecurityIdKeying keying, String storedIdentifier) throws NotFoundException {
    return keying == ISIN ? securityIsinService.getIsin(securityId) : storedIdentifier;
  }

  private List<HistoricalSecurityPrice> loadPricesFromDataSource(String urlPattern, long securityId, String externalSecurityId,
                                                                 HistoricalSecurityPriceDataSource dataSource) {
    HttpHeaders headers = new HttpHeaders();
    for (Map.Entry<String, String> header : dataSource.getRequestHeaders().entrySet()) {
      String formattedValue = valueFormatService.formatValue(header.getValue(), externalSecurityId).getFormattedValue();
      headers.add(header.getKey(), formattedValue);
    }
    HttpEntity<String> httpEntity = new HttpEntity<>(headers);

    FormattedValue url = valueFormatService.formatValue(urlPattern, externalSecurityId);
    ResponseEntity<String> response = restTemplate.exchange(url.getFormattedValue(), GET, httpEntity, String.class);
    log.info("Received {} from {} headers: {}", response.getStatusCode(), url, headers);
    if (!response.getStatusCode().is2xxSuccessful()) {
      log.error("Error while requesting prices for security {} using URL {}: {} {}", securityId, url, response.getStatusCode(), response.getBody());
      return List.of();
    }

    DocumentContext json = JsonPath.parse(response.getBody());
    List<Object> rawDates = json.read(dataSource.getJsonPathDate());
    List<Object> rawPrices = json.read(dataSource.getJsonPathValue());
    List<String> currency = parseCurrency(json, rawDates.size(), externalSecurityId, dataSource);

    if (rawDates.size() != rawPrices.size() || rawPrices.size() != currency.size()) {
      log.error("Received {} dates and {} prices and {} currencies from {} (securityId = {})",
          rawDates.size(), rawPrices.size(), currency.size(), url, securityId);
      return List.of();
    }

    List<HistoricalSecurityPrice> result = new LinkedList<>();
    HistoricalSecurityPrice historicalSecurityPrice;
    String mappedCurrencyCode;
    BigDecimal currencyMultiplier;
    for (int i = 0; i < rawPrices.size(); i++) {
      if (rawDates.get(i) == null || rawPrices.get(i) == null || currency.get(i) == null) {
        continue;
      }
      historicalSecurityPrice = new HistoricalSecurityPrice();
      historicalSecurityPrice.setSecurityId(securityId);
      historicalSecurityPrice.setDate(parseDate(rawDates.get(i).toString(), dataSource.getDateFormat()));
      historicalSecurityPrice.setPrice(bigDecimalParser.apply(rawPrices.get(i)));
      historicalSecurityPrice.setCurrency(currency.get(i));
      historicalSecurityPrice.setDataSourceId(dataSource.getId());

      mappedCurrencyCode = dataSource.getMappedCurrencyCode(currency.get(i));
      currencyMultiplier = dataSource.getMultiplier(currency.get(i));
      if (mappedCurrencyCode != null) {
        historicalSecurityPrice.setCurrency(mappedCurrencyCode);
      }
      if (currencyMultiplier != null) {
        historicalSecurityPrice.setPrice(historicalSecurityPrice.getPrice().multiply(currencyMultiplier, mathContext));
      }

      result.add(historicalSecurityPrice);
    }
    return result;
  }

  private LocalDate parseDate(String dateStr, String format) {
    if (TIMESTAMP_SECONDS.getValue().equals(format)) {
      long seconds = (long) parseDouble(dateStr);
      return LocalDate.ofInstant(Instant.ofEpochSecond(seconds), UTC);
    } else if (TIMESTAMP_MILLISECONDS.getValue().equals(format)) {
      long milliseconds = (long) parseDouble(dateStr);
      return LocalDate.ofInstant(Instant.ofEpochMilli(milliseconds), UTC);
    } else {
      DateTimeFormatter formatter = DateTimeFormatter.ofPattern(format);
      return LocalDate.parse(dateStr, formatter);
    }
  }

  private List<String> parseCurrency(DocumentContext json, int requiredSize, String externalSecurityId,
                                     HistoricalSecurityPriceDataSource dataSource) {
    String regex = dataSource.getRegexCurrency();
    Integer group = dataSource.getRegexCurrencyGroup();
    Object rawCurrency;
    List<String> result;

    if (dataSource.getJsonPathCurrency() == null) {
      rawCurrency = externalSecurityId;
    } else {
      rawCurrency = json.read(dataSource.getJsonPathCurrency());
    }

    if (rawCurrency instanceof List) {
      result = new ArrayList<>(((List<?>) rawCurrency).stream().map(Object::toString).toList());
    } else {
      result = new ArrayList<>(requiredSize);
      for (int i = 0; i < requiredSize; i++) {
        result.add(rawCurrency.toString());
      }
    }

    if (regex == null) {
      return result;
    }

    Pattern pattern = Pattern.compile(regex);
    Matcher matcher;
    String matchedGroup;

    for (int i = 0; i < result.size(); i++) {
      matcher = pattern.matcher(result.get(i));
      if (matcher.find()) {
        matchedGroup = matcher.group(group == null ? 0 : group);
        result.set(i, matchedGroup == null ? "" : matchedGroup);
      }
    }

    return result;
  }

  private boolean acceptDate(LocalDate localDate, HistoricalSecurityPriceDataSource dataSource) {
    Set<HistoricalSecurityPriceMarketCloseTime> marketCloseTimes = dataSource.getMarketCloseTimes();
    ZonedDateTime now = ZonedDateTime.now(clock);
    LocalDate today = now.toLocalDate();

    if (marketCloseTimes.isEmpty()) {
      return localDate.isBefore(today);
    }

    if (localDate.isAfter(now.toLocalDate())) {
      return false;
    }

    if (localDate.isBefore(today)) {
      return true;
    }

    ZoneId marketZone;
    ZonedDateTime marketCloseToday;
    for (HistoricalSecurityPriceMarketCloseTime marketCloseTime : marketCloseTimes) {
      marketZone = ZoneId.of(marketCloseTime.getTimeZone());
      marketCloseToday = ZonedDateTime.of(today, LocalTime.parse(marketCloseTime.getTime()), marketZone);
      if (now.isBefore(marketCloseToday)) {
        return false;
      }
    }
    return true;
  }

  private void convertLatestPrices(Map<Long, HistoricalSecurityPrice> latestPriceBySecurityId, List<HistoricalSecurityPrice> prices,
                                   String sourceCurrency, String currency) {
    List<CurrencyConversionRequest> conversionRequests = prices.stream()
        .map(price -> new CurrencyConversionRequest(price.getPrice(), price.getDate()))
        .toList();
    List<BigDecimal> converted = exchangeRateService.convertBestEffort(conversionRequests, sourceCurrency, currency);
    for (int i = 0; i < prices.size(); i++) {
      BigDecimal price = converted.get(i);
      if (price == null) {
        latestPriceBySecurityId.remove(prices.get(i).getSecurityId());
      } else {
        prices.get(i).setPrice(price);
        prices.get(i).setCurrency(currency);
      }
    }
  }
}
