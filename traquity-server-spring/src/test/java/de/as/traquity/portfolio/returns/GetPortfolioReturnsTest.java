package de.as.traquity.portfolio.returns;

import static integration.Accuracy.ACCURACY_ONE_THOUSANDTH;
import static integration.PortfolioIds.PURCHASE_VALUE_ZERO;
import static integration.PortfolioIds.EMPTY_PORTFOLIO;
import static integration.PortfolioIds.FIRST_PORTFOLIO;
import static integration.PortfolioIds.OTHER_PORTFOLIO;
import static integration.PortfolioIds.USD_PORTFOLIO_1;
import static integration.PortfolioIds.VALUE_ZERO_PORTFOLIO;
import static integration.PortfolioIds.WEEKEND_FIRST_TRANSACTION_PORTFOLIO;
import static integration.SecurityIds.AAPL;
import static integration.SecurityIds.ASML;
import static integration.SecurityIds.CRM;
import static integration.SecurityIds.DHR;
import static integration.SecurityIds.HAG;
import static integration.SecurityIds.MAIN;
import static integration.SecurityIds.MSFT;
import static integration.SecurityIds.NVDA;
import static integration.SecurityIds.QCOM;
import static integration.SecurityIds.VNGGF;
import static java.math.BigDecimal.ZERO;
import static java.time.DayOfWeek.SATURDAY;
import static java.time.DayOfWeek.SUNDAY;
import static java.time.Month.DECEMBER;
import static java.time.Month.FEBRUARY;
import static java.time.Month.JANUARY;
import static java.time.Month.JULY;
import static java.time.Month.MARCH;
import static java.time.Month.OCTOBER;
import static java.util.Collections.nCopies;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.context.jdbc.SqlMergeMode.MergeMode.MERGE;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.portfolio.returns.api.model.PortfolioReturnsDto;
import de.as.traquity.portfolio.returns.api.model.PortfolioValueDto;
import integration.IntegrationTest;
import integration.sql.TestDataQuery;
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Date;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlMergeMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class GetPortfolioReturnsTest {

  private static final String ENDPOINT = "/portfolio-returns";

  private static final LocalDate LAST_PRICE_DATE = LocalDate.of(2023, DECEMBER, 29);
  private static final BigDecimal PRICE_ON_LAST_PRICE_DATE = new BigDecimal("100");
  // chosen so the expected portfolio values on LAST_PRICE_DATE are exact
  private static final Map<String, BigDecimal> RATES_FROM_EUR_ON_LAST_PRICE_DATE = Map.ofEntries(
      Map.entry("USD", new BigDecimal("1.6")),
      Map.entry("JPY", new BigDecimal("160")),
      Map.entry("GBP", new BigDecimal("0.8")),
      Map.entry("CHF", new BigDecimal("1")),
      Map.entry("SEK", new BigDecimal("10")),
      Map.entry("NOK", new BigDecimal("12.5")),
      Map.entry("DKK", new BigDecimal("6.4")),
      Map.entry("PLN", new BigDecimal("4")),
      Map.entry("AUD", new BigDecimal("2")),
      Map.entry("CAD", new BigDecimal("1.25")));

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private MockMvc mockMvc;

  @MockitoBean
  private Clock clock;

  @BeforeEach
  void beforeEach() {
    when(clock.instant()).thenReturn(Instant.parse("2024-01-01T16:37:08Z"));
    when(clock.getZone()).thenReturn(ZoneId.of("Europe/Berlin"));
  }

  @Test
  void getPortfolioReturns_onePortfolio_ok() throws Exception {
    MvcResult mvcResult = getPortfolioReturns(Set.of(OTHER_PORTFOLIO)).andExpect(status().isOk()).andReturn();
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);
    List<PortfolioValueDto> values = responseBody.getValues();

    assertThat(responseBody.getExtendedInternalRateOfReturn()).isCloseTo(new BigDecimal("0.01497"), ACCURACY_ONE_THOUSANDTH);

    // check length - 2024-01-01 itself is dropped: its value is identical to the day before (no transaction/price update since 2023-05-17),
    // so it's treated as a duplicate "today" with no fresh closing price yet, and 2023-12-29 (Friday) becomes the new last entry
    assertThat(values).hasSize(726);

    // check first entry - no historical price exists yet for Hensoldt, so the BUY's own price (1269 / 100 shares) values the position
    PortfolioValueDto portfolioValueDto = values.getFirst();
    assertThat(portfolioValueDto.getDate()).isEqualTo(LocalDate.of(2021, MARCH, 19));
    assertThat(portfolioValueDto.getInvestedCapital()).isCloseTo(new BigDecimal("1269"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getCashPosition()).isCloseTo(ZERO, ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getAbsoluteValue()).isCloseTo(new BigDecimal("1269"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getPerformanceAbsolute()).isCloseTo(ZERO, ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getPerformanceRelative()).isCloseTo(ZERO, ACCURACY_ONE_THOUSANDTH);

    // check last entry - still no real historical price for Hensoldt/Nvidia, so both positions are valued at their latest BUY's implied price
    portfolioValueDto = values.getLast();
    assertThat(portfolioValueDto.getDate()).isEqualTo(LocalDate.of(2023, DECEMBER, 29));
    assertThat(portfolioValueDto.getInvestedCapital()).isCloseTo(new BigDecimal("4130.12"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getCashPosition()).isCloseTo(new BigDecimal("137.67"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getAbsoluteValue()).isCloseTo(new BigDecimal("4134.28"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getPerformanceAbsolute()).isCloseTo(new BigDecimal("4.16"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getPerformanceRelative()).isCloseTo(new BigDecimal("0.000813"), ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
        INSERT INTO HISTORICAL_SECURITY_PRICE (SECURITY_ID, DATA_SOURCE_ID, PRICE, CURRENCY, DATE, CREATED_AT, UPDATED_AT)
        VALUES ((SELECT ID FROM SECURITY WHERE NAME = 'Hensoldt'), 101, 33.8, 'EUR', '2023-12-31', current_timestamp, current_timestamp),
               ((SELECT ID FROM SECURITY WHERE NAME = 'Amazon'), 101, 151.94, 'USD', '2023-12-31', current_timestamp, current_timestamp),
               ((SELECT ID FROM SECURITY WHERE NAME = 'LVMH'), 101, 614.6, 'EUR', '2023-12-31', current_timestamp, current_timestamp),
               ((SELECT ID FROM SECURITY WHERE NAME = 'Nvidia'), 101, 495.22, 'USD', '2023-12-31', current_timestamp, current_timestamp);
      
        INSERT INTO EXCHANGE_RATE (DATE, BASE_CURRENCY, TARGET_CURRENCY, EXCHANGE_RATE, CREATED_AT, UPDATED_AT, VERSION)
        VALUES ('2023-12-31', 'EUR', 'USD', '1.1056', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getPortfolioReturns_twoPortfolios_ok() throws Exception {
    MvcResult mvcResult = getPortfolioReturns(Set.of(FIRST_PORTFOLIO, OTHER_PORTFOLIO)).andExpect(status().isOk()).andReturn();
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);
    List<PortfolioValueDto> values = responseBody.getValues();

    assertThat(responseBody.getExtendedInternalRateOfReturn()).isCloseTo(new BigDecimal("0.25235"), ACCURACY_ONE_THOUSANDTH);

    // check length
    assertThat(values).hasSize(906);

    // check first entry - no historical price exists yet for Amazon, so the BUY's own price (3789.45 / 1.35 shares) values the position;
    // the fee (10) isn't part of that price, but is part of investedCapital, hence the small negative performance on the purchase day itself
    PortfolioValueDto portfolioValueDto = values.getFirst();
    assertThat(portfolioValueDto.getDate()).isEqualTo(LocalDate.of(2020, JULY, 13));
    assertThat(portfolioValueDto.getInvestedCapital()).isCloseTo(new BigDecimal("3799.45"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getCashPosition()).isCloseTo(new BigDecimal("0"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getAbsoluteValue()).isCloseTo(new BigDecimal("3789.45"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getPerformanceAbsolute()).isCloseTo(new BigDecimal("-10"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getPerformanceRelative()).isCloseTo(new BigDecimal("-0.00263"), ACCURACY_ONE_THOUSANDTH);

    // check last entry
    portfolioValueDto = values.getLast();
    assertThat(portfolioValueDto.getDate()).isEqualTo(LocalDate.of(2024, JANUARY, 1));
    assertThat(portfolioValueDto.getInvestedCapital()).isCloseTo(new BigDecimal("17559.28"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getCashPosition()).isCloseTo(new BigDecimal("33.49"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getAbsoluteValue()).isCloseTo(new BigDecimal("30621.76599"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getPerformanceAbsolute()).isCloseTo(new BigDecimal("13062.48599"), ACCURACY_ONE_THOUSANDTH);
    assertThat(portfolioValueDto.getPerformanceRelative()).isCloseTo(new BigDecimal("0.74391"), ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
        INSERT INTO HISTORICAL_SECURITY_PRICE (SECURITY_ID, DATA_SOURCE_ID, PRICE, CURRENCY, DATE, CREATED_AT, UPDATED_AT)
        VALUES ((SELECT ID FROM SECURITY WHERE NAME = 'Hensoldt'), 101, 33.8, 'EUR', '2024-01-01', current_timestamp, current_timestamp);
      """)
  void getPortfolioReturns_lastDayHasFreshPrice_notRemoved() throws Exception {
    // unlike getPortfolioReturns_onePortfolio_ok, "today" (2024-01-01) now has its own real closing price, so its value differs from the
    // day before and it must be kept as the last entry and not dropped as a stale duplicate
    MvcResult mvcResult = getPortfolioReturns(Set.of(OTHER_PORTFOLIO)).andExpect(status().isOk()).andReturn();
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);
    List<PortfolioValueDto> values = responseBody.getValues();

    assertThat(values).hasSize(727);

    PortfolioValueDto portfolioValueDto = values.getLast();
    assertThat(portfolioValueDto.getDate()).isEqualTo(LocalDate.of(2024, JANUARY, 1));
    assertThat(portfolioValueDto.getAbsoluteValue()).isCloseTo(new BigDecimal("9434.28"), ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
        INSERT INTO HISTORICAL_SECURITY_PRICE (SECURITY_ID, DATA_SOURCE_ID, PRICE, CURRENCY, DATE, CREATED_AT, UPDATED_AT)
        VALUES ((SELECT ID FROM SECURITY WHERE NAME = 'Hensoldt'), 101, 13.00, 'EUR', '2021-06-01', current_timestamp, current_timestamp);
        UPDATE HISTORICAL_SECURITY_PRICE SET DATA_SOURCE_ID = 101, PRICE = '200.00'
        WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Nvidia') AND DATE = '2021-09-28';
      """)
  void getPortfolioReturns_transactionPricesFillGapsButNeverReplaceARealPrice_ok() throws Exception {
    MvcResult mvcResult = getPortfolioReturns(Set.of(OTHER_PORTFOLIO)).andExpect(status().isOk()).andReturn();
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);
    List<PortfolioValueDto> values = responseBody.getValues();

    // Hensoldt-only holding; the 2021-06-01 real quote (13.00) is more recent than the 2021-03-19 BUY's implied price (12.69) and wins
    assertThat(findByDate(values, LocalDate.of(2021, JULY, 1)).getAbsoluteValue())
        .isCloseTo(new BigDecimal("1300"), ACCURACY_ONE_THOUSANDTH);

    // Nvidia's real quote (200.00) lands on the same day as its only BUY (implied price 178.96) - the real quote must win the tie:
    // 100 * 13.00 (Hensoldt, unchanged) + 5.5 * 200.00 (Nvidia) = 2400
    assertThat(findByDate(values, LocalDate.of(2021, OCTOBER, 1)).getAbsoluteValue())
        .isCloseTo(new BigDecimal("2400"), ACCURACY_ONE_THOUSANDTH);

    // the 2022-01-19 Hensoldt BUY (150 @ 1890, i.e. 12.6/share) has no real quote of its own, but is more recent than the 2021-06-01
    // real quote, so it now values the whole Hensoldt position: 250 * 12.6 (Hensoldt) + 5.5 * 200.00 (Nvidia, unchanged) = 4250
    assertThat(findByDate(values, LocalDate.of(2022, FEBRUARY, 1)).getAbsoluteValue())
        .isCloseTo(new BigDecimal("4250"), ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  void getPortfolioReturns_investedCapitalZero_ok() throws Exception {
    MvcResult mvcResult = getPortfolioReturns(Set.of(PURCHASE_VALUE_ZERO)).andExpect(status().isOk()).andReturn();
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);
    List<PortfolioValueDto> values = responseBody.getValues();

    // first entry - the free buy of 40 Alphabet A shares sets no price, so they are worth 40 * 51.47 from the BUY 101 of the same date
    PortfolioValueDto portfolioValueDto = values.getFirst();
    assertThat(portfolioValueDto.getDate()).isEqualTo(LocalDate.of(2020, MARCH, 13));
    assertThat(portfolioValueDto.getInvestedCapital()).isEqualByComparingTo(ZERO);
    assertThat(portfolioValueDto.getAbsoluteValue()).isEqualByComparingTo("2058.8");
    assertThat(portfolioValueDto.getPerformanceAbsolute()).isEqualByComparingTo("2058.8");
    assertThat(portfolioValueDto.getPerformanceRelative()).isNull();

    // last entry - 40 * 126.76 against an invested capital of 0
    portfolioValueDto = values.getLast();
    assertThat(portfolioValueDto.getDate()).isEqualTo(LocalDate.of(2023, DECEMBER, 29));
    assertThat(portfolioValueDto.getInvestedCapital()).isEqualByComparingTo(ZERO);
    assertThat(portfolioValueDto.getAbsoluteValue()).isEqualByComparingTo("5070.4");
    assertThat(portfolioValueDto.getPerformanceAbsolute()).isEqualByComparingTo("5070.4");
    assertThat(portfolioValueDto.getPerformanceRelative()).isNull();
  }

  @Test
  void getPortfolioReturns_valueAndInvestedCapitalZero_performanceRelativeZero() throws Exception {
    when(clock.instant()).thenReturn(Instant.parse("2024-01-03T12:00:00Z")); // the day after the free BUY 304

    MvcResult mvcResult = getPortfolioReturns(Set.of(VALUE_ZERO_PORTFOLIO)).andExpect(status().isOk()).andReturn();
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);

    // the free share of Realty Income has no price at all, so value and invested capital are both 0
    PortfolioValueDto portfolioValueDto = responseBody.getValues().getFirst();
    assertThat(portfolioValueDto.getDate()).isEqualTo(LocalDate.of(2024, JANUARY, 2));
    assertThat(portfolioValueDto.getInvestedCapital()).isEqualByComparingTo(ZERO);
    assertThat(portfolioValueDto.getAbsoluteValue()).isEqualByComparingTo(ZERO);
    assertThat(portfolioValueDto.getPerformanceAbsolute()).isEqualByComparingTo(ZERO);
    assertThat(portfolioValueDto.getPerformanceRelative()).isEqualByComparingTo(ZERO);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (2001, '2023-12-18', '10:00:00', 100, (SELECT ID FROM SECURITY WHERE NAME = 'Hensoldt'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (2002, '2023-12-19', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Hensoldt'), 'SELL', '5', null, '50', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              -- buy has deliberately a higher ID than sell: As both don't have a time, breaking the sorting by ID is a thing to get wrong easily during calculation
              (2003, '2023-12-19', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Hensoldt'), 'BUY', '5', null, '50', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getPortfolioReturns_sameDayBuyAndSellWithoutTime_sellFundsBuy() throws Exception {
    MvcResult mvcResult = getPortfolioReturns(Set.of(100L)).andExpect(status().isOk()).andReturn();
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);

    PortfolioValueDto portfolioValueDto = findByDate(responseBody.getValues(), LocalDate.of(2023, DECEMBER, 19));
    assertThat(portfolioValueDto.getInvestedCapital()).isEqualByComparingTo("100");
    assertThat(portfolioValueDto.getCashPosition()).isEqualByComparingTo(ZERO);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'USD', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (2001, '2023-11-30', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'BUY', '10', null, '400', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO HISTORICAL_SECURITY_PRICE (SECURITY_ID, DATA_SOURCE_ID, PRICE, CURRENCY, DATE, CREATED_AT, UPDATED_AT)
      VALUES ((SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 103, 28.5, 'GBP', '2023-12-01', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      """)
  void getPortfolioReturns_priceInNeitherEurNorPortfolioCurrency_convertedThroughEur() throws Exception {
    MvcResult mvcResult = getPortfolioReturns(Set.of(100L)).andExpect(status().isOk()).andReturn();
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);

    // 10 * 28.5 (GBP) * 1.0875 (EUR to USD) / 0.86045 (EUR to GBP), the rates of 2023-12-01
    assertThat(findByDate(responseBody.getValues(), LocalDate.of(2023, DECEMBER, 1)).getAbsoluteValue())
        .isCloseTo(new BigDecimal("360.20396"), ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  void getPortfolioReturns_noTransactions_ok() throws Exception {
    MvcResult mvcResult = getPortfolioReturns(Set.of(EMPTY_PORTFOLIO)).andExpect(status().isOk()).andReturn();
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);
    List<PortfolioValueDto> values = responseBody.getValues();
    assertThat(responseBody.getExtendedInternalRateOfReturn()).isZero();
    assertThat(values).isEmpty();
  }

  @Test
  void getPortfolioReturns_allTransactionsInTheFuture_ok() throws Exception {
    // precondition: the portfolio has at least one transactions AND all transactions are in the future
    assertThat(TestDataQuery.getTransactionCountByPortfolioId(WEEKEND_FIRST_TRANSACTION_PORTFOLIO)).isPositive();
    assertThat(TestDataQuery.getTransactionCountByPortfolioIdOnOrBefore(WEEKEND_FIRST_TRANSACTION_PORTFOLIO,
        LocalDate.of(2024, JANUARY, 1))).isZero();

    MvcResult mvcResult = getPortfolioReturns(Set.of(WEEKEND_FIRST_TRANSACTION_PORTFOLIO)).andExpect(status().isOk()).andReturn();
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);
    assertThat(responseBody.getExtendedInternalRateOfReturn()).isZero();
    assertThat(responseBody.getValues()).isEmpty();
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = "DELETE FROM EXCHANGE_RATE;")
  void getPortfolioReturns_tenYearsOfForeignCurrencyPrices_respondsWithinAcceptableTime() throws Exception {
    // one distinct, non-EUR currency per security (see ServerConfigurationServiceImpl.SUPPORTED_CURRENCIES) - every
    // single price row now needs its own currency pair's exchange rate, instead of all 10 sharing one
    List<String> currencies = List.of("USD", "JPY", "GBP", "CHF", "SEK", "NOK", "DKK", "PLN", "AUD", "CAD");
    insertTenYearsOfPrices(EMPTY_PORTFOLIO, currencies, currencies);

    long start = System.currentTimeMillis();
    MvcResult mvcResult = getPortfolioReturns(Set.of(EMPTY_PORTFOLIO)).andExpect(status().isOk()).andReturn();
    long elapsed = System.currentTimeMillis() - start;
    assertThat(elapsed).isLessThan(3000);

    // ensures every price on LAST_PRICE_DATE is converted into EUR: 10 shares * PRICE_ON_LAST_PRICE_DATE / the price currency's rate in
    // RATES_FROM_EUR_ON_LAST_PRICE_DATE, summed over the ten securities
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);
    assertThat(findByDate(responseBody.getValues(), LAST_PRICE_DATE).getAbsoluteValue()).isEqualByComparingTo("4767.5");
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      DELETE FROM EXCHANGE_RATE;
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'GBP Portfolio', 'GBP', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getPortfolioReturns_tenYearsOfPricesConvertedThroughEur_respondsWithinAcceptableTime() throws Exception {
    // every price is in USD and the only rates stored are from EUR into USD and into GBP, so EUR is the only route from USD to GBP
    insertTenYearsOfPrices(100, nCopies(10, "USD"), List.of("USD", "GBP"));

    long start = System.currentTimeMillis();
    MvcResult mvcResult = getPortfolioReturns(Set.of(100L)).andExpect(status().isOk()).andReturn();
    long elapsed = System.currentTimeMillis() - start;
    assertThat(elapsed).isLessThan(3000);

    // ensures every price on LAST_PRICE_DATE is converted into GBP through EUR: 10 securities * 10 shares * PRICE_ON_LAST_PRICE_DATE *
    // GBP's rate / USD's rate, both in RATES_FROM_EUR_ON_LAST_PRICE_DATE
    PortfolioReturnsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PortfolioReturnsDto.class);
    assertThat(findByDate(responseBody.getValues(), LAST_PRICE_DATE).getAbsoluteValue()).isEqualByComparingTo("5000");
  }

  private void insertTenYearsOfPrices(long portfolioId, List<String> priceCurrencies, List<String> currenciesWithRatesFromEur)
      throws SQLException {
    List<Long> securityIds = List.of(MSFT, AAPL, HAG, VNGGF, ASML, NVDA, DHR, CRM, MAIN, QCOM);
    LocalDate firstDate = LocalDate.of(2014, JANUARY, 1);
    Random random = new Random();

    try (Connection connection = DriverManager.getConnection("jdbc:h2:mem:traquity", "test-user", "test-password")) {
      PreparedStatement priceStatement = connection.prepareStatement("""
          MERGE INTO HISTORICAL_SECURITY_PRICE (SECURITY_ID, DATA_SOURCE_ID, PRICE, CURRENCY, DATE, CREATED_AT, UPDATED_AT)
          KEY (SECURITY_ID, DATE)
          VALUES (?, 101, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          """);
      PreparedStatement exchangeRateStatement = connection.prepareStatement("""
          INSERT INTO EXCHANGE_RATE (DATE, BASE_CURRENCY, TARGET_CURRENCY, EXCHANGE_RATE, CREATED_AT, UPDATED_AT, VERSION)
          VALUES (?, 'EUR', ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0)
          """);

      for (LocalDate date = firstDate; !date.isAfter(LAST_PRICE_DATE); date = date.plusDays(1)) {
        if (date.getDayOfWeek() == SATURDAY || date.getDayOfWeek() == SUNDAY) {
          continue;
        }
        boolean lastPriceDate = date.equals(LAST_PRICE_DATE);

        for (String currency : currenciesWithRatesFromEur) {
          exchangeRateStatement.setDate(1, Date.valueOf(date));
          exchangeRateStatement.setString(2, currency);
          exchangeRateStatement.setBigDecimal(3,
              lastPriceDate ? RATES_FROM_EUR_ON_LAST_PRICE_DATE.get(currency) : BigDecimal.valueOf(1 + random.nextDouble()));
          exchangeRateStatement.addBatch();
        }

        for (int i = 0; i < securityIds.size(); i++) {
          priceStatement.setLong(1, securityIds.get(i));
          priceStatement.setBigDecimal(2, lastPriceDate ? PRICE_ON_LAST_PRICE_DATE : BigDecimal.valueOf(1 + random.nextDouble() * 500));
          priceStatement.setString(3, priceCurrencies.get(i));
          priceStatement.setDate(4, Date.valueOf(date));
          priceStatement.addBatch();
        }
      }
      exchangeRateStatement.executeBatch();
      priceStatement.executeBatch();

      PreparedStatement transactionStatement = connection.prepareStatement("""
          INSERT INTO TRANSACTION (DATE, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, GROSS_VALUE, CREATED_AT, UPDATED_AT, VERSION)
          VALUES ('2014-01-01', ?, ?, 'BUY', '10', '1000', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0)
          """);
      for (long securityId : securityIds) {
        transactionStatement.setLong(1, portfolioId);
        transactionStatement.setLong(2, securityId);
        transactionStatement.addBatch();
      }
      transactionStatement.executeBatch();
    }
  }

  /**
   * First and only transaction is on Saturday, June 1st 2024. When calculating performance on Sunday, June 2nd 2024, a valid result shall be
   */
  @Test
  void getPortfolioReturns_firstTransactionOnWeekendWithNoTradingDayYet_ok() throws Exception {
    // first (and only) transaction is on Saturday 2024-06-01; "now" is still within the same weekend (Sunday)
    when(clock.instant()).thenReturn(Instant.parse("2024-06-02T10:00:00Z"));
    MvcResult mvcResult = getPortfolioReturns(Set.of(WEEKEND_FIRST_TRANSACTION_PORTFOLIO)).andExpect(status().isOk()).andReturn();
  }

  @Test
  void getPortfolioReturns_differentCurrencies_badRequest() throws Exception {
    MvcResult mvcResult = getPortfolioReturns(Set.of(FIRST_PORTFOLIO, USD_PORTFOLIO_1)).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPortfolioReturns_emptyPortfolioIds_badRequest() throws Exception {
    MvcResult mvcResult = getPortfolioReturns(Set.of()).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPortfolioReturns_noPortfolioIdsQueryParam_badRequest() throws Exception {
    MvcResult mvcResult = mockMvc.perform(get(ENDPOINT)).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPortfolioReturns_onePortfolioIdDoesNotExist_notFound() throws Exception {
    MvcResult mvcResult = getPortfolioReturns(Set.of(FIRST_PORTFOLIO, 999L)).andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  private ResultActions getPortfolioReturns(Set<Long> portfolioIds) throws Exception {
    StringBuilder urlBuilder = new StringBuilder(ENDPOINT).append("?portfolioIds=");
    for (Long portfolioId : portfolioIds) {
      urlBuilder.append(portfolioId).append(",");
    }
    urlBuilder.deleteCharAt(urlBuilder.length() - 1); // remove last comma

    String url = urlBuilder.toString();
    return mockMvc.perform(get(url));
  }

  private PortfolioValueDto findByDate(List<PortfolioValueDto> values, LocalDate date) {
    return values.stream().filter(value -> value.getDate().equals(date)).findFirst()
        .orElseThrow(() -> new AssertionError("No PortfolioValue found for date " + date));
  }
}
