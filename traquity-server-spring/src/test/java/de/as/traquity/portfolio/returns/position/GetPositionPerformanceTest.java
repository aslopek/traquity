package de.as.traquity.portfolio.returns.position;

import static integration.Accuracy.ACCURACY_ONE_MILLIONTH;
import static integration.PortfolioIds.PURCHASE_VALUE_ZERO;
import static integration.PortfolioIds.FIRST_PORTFOLIO;
import static integration.PortfolioIds.GROUPED_SECURITIES_PORTFOLIO;
import static integration.PortfolioIds.POSITION_PERFORMANCE_PORTFOLIO;
import static integration.SecurityIds.GOOG;
import static integration.SecurityIds.GOOGL;
import static integration.SecurityIds.QCOM;
import static integration.SecurityIds.TMO;
import static java.math.BigDecimal.ZERO;
import static java.time.Month.DECEMBER;
import static java.time.Month.FEBRUARY;
import static java.time.Month.JANUARY;
import static java.time.Month.JULY;
import static java.time.Month.JUNE;
import static java.time.Month.MARCH;
import static java.time.Month.OCTOBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.context.jdbc.SqlMergeMode.MergeMode.MERGE;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.portfolio.returns.api.model.PositionPerformanceDto;
import integration.IntegrationTest;
import integration.PortfolioIds;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlMergeMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@IntegrationTest
class GetPositionPerformanceTest {

  private static final String ENDPOINT = "/portfolio-returns/position?portfolioIds=%s&securityIds=%s";
  private static final String ENDPOINT_NO_SECURITY_IDS = "/portfolio-returns/position?portfolioIds=%s";
  private static final ZoneId ZONE = ZoneId.of("Europe/Berlin");
  private static final LocalDate TODAY = LocalDate.of(2025, JANUARY, 2);

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private MockMvc mockMvc;

  @MockitoBean
  private Clock clock;

  @BeforeEach
  void beforeEach() {
    setToday(TODAY);
  }

  @Test
  void getPositionPerformance_positionPerformancePortfolio_googl_ok() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, GOOGL);

    assertThat(body.getCurrency()).isEqualTo("EUR");
    assertThat(body.getBuysGross()).isEqualByComparingTo(BigDecimal.valueOf(-3900.0)); // -(1500 + 2400)
    assertThat(body.getSellsGross()).isEqualByComparingTo(BigDecimal.valueOf(1800.0)); // the single SELL
    assertThat(body.getDividendsGross()).isEqualByComparingTo(BigDecimal.valueOf(40.0)); // 32 + 8
    assertThat(body.getTaxes()).isEqualByComparingTo(BigDecimal.valueOf(-60.0)); // -(40 + 8 + 2 + 15 + 5 -10)
    assertThat(body.getFees()).isEqualByComparingTo(BigDecimal.valueOf(-40.0)); // -(20 + 10 + 10)
    assertThat(body.getNetCashFlow()).isEqualByComparingTo(BigDecimal.valueOf(-2160.0)); // sum of lines above
    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(2535.2)); // 20 shares still held x 126.76
    assertThat(body.getCostBasis()).isEqualByComparingTo(BigDecimal.valueOf(4000.0)); // -(buys - taxes - fees)
    assertThat(body.getPerformanceAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(375.2)); // net cash flow + current size absolute
    assertThat(body.getPerformanceRelative()).isEqualByComparingTo(BigDecimal.valueOf(0.0938)); // performance absolute / cost basis

    // solves the net values of transactions 401-407 and the current size absolute on today
    assertThat(body.getExtendedInternalRateOfReturn()).isCloseTo(new BigDecimal("0.0370597"), ACCURACY_ONE_MILLIONTH);

    assertThat(body.getFirstTransactionDate()).isEqualTo(LocalDate.of(2021, FEBRUARY, 15)); // transaction 401
    assertThat(body.getValuationDate()).isEqualTo(TODAY); // shares still held

    // chains every transaction date's growth factor and the current size absolute on today; the refund of transaction 407 is paid out
    // at the end of its date, the tax of transaction 406 put in at its start
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("0.1156486"), ACCURACY_ONE_MILLIONTH);
    // spread over the 1417 days from transaction 401 to today
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("0.0286102"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (2001, '2023-03-13', null, (SELECT ID FROM PORTFOLIO WHERE NAME = 'Position Performance'), (SELECT ID FROM SECURITY WHERE NAME = 'Alphabet A'), 'BUY', '1', null, '0', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getPositionPerformance_positionPerformancePortfolio_googl_freeShareWhileHolding_countsAsGain() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, GOOGL);

    // the free share is worth 116.98 at the end of its date, against nothing put in; the 35 shares held keep the date's divisor above 0
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("0.1474558"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("0.0360905"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  void getPositionPerformance_purchaseValueZero_googl_performanceRelativeInfinite() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(PURCHASE_VALUE_ZERO, GOOGL);

    assertThat(body.getCurrency()).isEqualTo("EUR");
    assertThat(body.getBuysGross()).isEqualByComparingTo(ZERO);
    assertThat(body.getSellsGross()).isEqualByComparingTo(ZERO);
    assertThat(body.getDividendsGross()).isEqualByComparingTo(ZERO);
    assertThat(body.getTaxes()).isEqualByComparingTo(ZERO);
    assertThat(body.getFees()).isEqualByComparingTo(ZERO);
    assertThat(body.getNetCashFlow()).isEqualByComparingTo(ZERO);
    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(5070.40)); // 40 split-adjusted shares x 126.76
    assertThat(body.getCostBasis()).isEqualByComparingTo(ZERO);
    assertThat(body.getPerformanceAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(5070.40)); // net cash flow + current size absolute
    assertThat(body.getPerformanceRelative()).isNull();

    assertThat(body.getExtendedInternalRateOfReturn()).isNull(); // a zero flow and a positive current size have no root
    assertThat(body.getFirstTransactionDate()).isEqualTo(LocalDate.of(2020, MARCH, 13)); // transaction 301
    assertThat(body.getValuationDate()).isEqualTo(TODAY); // shares still held

    // free shares only: their value grows from nothing to 40 x 51.47 on transaction 301's date
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isNull();
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isNull();
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      DELETE FROM HISTORICAL_SECURITY_PRICE
      WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Alphabet A');
      """)
  void getPositionPerformance_purchaseValueZero_googl_noKnownPrice_noRate() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(PURCHASE_VALUE_ZERO, GOOGL);

    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(ZERO); // share price not known (shares were 'free', no data source)
    assertThat(body.getExtendedInternalRateOfReturn()).isNull(); // a zero flow and a zero current size are solved by every rate
    assertThat(body.getFirstTransactionDate()).isEqualTo(LocalDate.of(2020, MARCH, 13)); // transaction 301
    assertThat(body.getValuationDate()).isEqualTo(TODAY); // shares still held

    // nothing put in, paid out or worth anything at any time
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isEqualByComparingTo(ZERO);
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isEqualByComparingTo(ZERO);
  }

  @Test
  void getPositionPerformance_positionPerformancePortfolio_noSecurityIds_includesEverySecurity() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT_NO_SECURITY_IDS, POSITION_PERFORMANCE_PORTFOLIO)))
        .andExpect(status().isOk()).andReturn();
    PositionPerformanceDto body =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PositionPerformanceDto.class);

    assertThat(body.getBuysGross()).isEqualByComparingTo(BigDecimal.valueOf(-12140.0)); // -(1500 + 2400 + 990 + 1250 + 2500 + 3500)
    assertThat(body.getSellsGross()).isEqualByComparingTo(BigDecimal.valueOf(9200.0)); // 1800 + 5550 + 1850
    assertThat(body.getDividendsGross()).isEqualByComparingTo(BigDecimal.valueOf(140.0)); // 32 + 8 + 60 + 40
    assertThat(body.getTaxes()).isEqualByComparingTo(BigDecimal.valueOf(-210.0)); // -(40 + 100 + 20 + 8 + 2 + 20 + 10 + 15 + 5 -10)
    assertThat(body.getFees()).isEqualByComparingTo(BigDecimal.valueOf(-150.0)); // -(20 + 10 + 10 + 25 + 25 + 10 + 30 + 20)
    assertThat(body.getNetCashFlow()).isEqualByComparingTo(BigDecimal.valueOf(-3160.0)); // sum of lines above

    // 20 x 126.76 (GOOGL) + 9 x 127.68 (GOOG) + 10 x 125.0 (QCOM, derived from transaction 409); TMO fully sold
    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(4934.32));
    assertThat(body.getCostBasis()).isEqualByComparingTo(BigDecimal.valueOf(12500.0)); // -(buys - taxes - fees)
    assertThat(body.getPerformanceAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(1774.32)); // net cash flow + current size absolute
    assertThat(body.getPerformanceRelative()).isEqualByComparingTo(BigDecimal.valueOf(0.1419456)); // performance absolute / cost basis

    // every net value in full; keeping sales, dividends and the tax refund as cash for later buys and taxes would yield a different value
    assertThat(body.getExtendedInternalRateOfReturn()).isCloseTo(new BigDecimal("0.1163106"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getFirstTransactionDate()).isEqualTo(LocalDate.of(2021, FEBRUARY, 15)); // transaction 401
    assertThat(body.getValuationDate()).isEqualTo(TODAY); // shares still held

    // the BUY 408 meets the GOOGL shares held at their price of the day before, 126.68 from 2023-09-20, not at 120 on the date of TAX 407
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("0.2753958"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("0.0647101"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  void getPositionPerformance_emptyPortfolio_zeroes() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(PortfolioIds.EMPTY_PORTFOLIO, GOOGL);

    assertThat(body.getCurrency()).isEqualTo("EUR");
    assertThat(body.getBuysGross()).isEqualByComparingTo(ZERO);
    assertThat(body.getSellsGross()).isEqualByComparingTo(ZERO);
    assertThat(body.getDividendsGross()).isEqualByComparingTo(ZERO);
    assertThat(body.getTaxes()).isEqualByComparingTo(ZERO);
    assertThat(body.getFees()).isEqualByComparingTo(ZERO);
    assertThat(body.getNetCashFlow()).isEqualByComparingTo(ZERO);
    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(ZERO);
    assertThat(body.getCostBasis()).isEqualByComparingTo(ZERO);
    assertThat(body.getPerformanceAbsolute()).isEqualByComparingTo(ZERO);
    assertThat(body.getPerformanceRelative()).isEqualByComparingTo(ZERO);

    assertThat(body.getExtendedInternalRateOfReturn()).isNull();
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isNull();
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isNull();
    assertThat(body.getFirstTransactionDate()).isNull();
    assertThat(body.getValuationDate()).isNull();
  }

  @Test
  void getPositionPerformance_qualcomm_valuedOnFirstTransactionDate_noRate() throws Exception {
    setToday(LocalDate.of(2023, OCTOBER, 23)); // the date of the single BUY 409

    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, QCOM);

    assertThat(body.getExtendedInternalRateOfReturn()).isNull();
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isEqualByComparingTo(ZERO); // 10 x 125.0 / 1250.0 - 1
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isNull(); // a window of a single day
    assertThat(body.getFirstTransactionDate()).isEqualTo(LocalDate.of(2023, OCTOBER, 23));
    assertThat(body.getValuationDate()).isEqualTo(LocalDate.of(2023, OCTOBER, 23));
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      DELETE FROM HISTORICAL_SECURITY_PRICE
      WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Qualcomm');
      """)
  void getPositionPerformance_qualcomm_noKnownPrice_valuedAtZero() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, QCOM);

    assertThat(body.getBuysGross()).isEqualByComparingTo(BigDecimal.valueOf(-1250.0)); // the single BUY
    assertThat(body.getSellsGross()).isEqualByComparingTo(ZERO);
    assertThat(body.getDividendsGross()).isEqualByComparingTo(ZERO);
    assertThat(body.getTaxes()).isEqualByComparingTo(ZERO);
    assertThat(body.getFees()).isEqualByComparingTo(ZERO);
    assertThat(body.getNetCashFlow()).isEqualByComparingTo(BigDecimal.valueOf(-1250.0)); // sum of lines above
    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(ZERO); // 10 shares without a price
    assertThat(body.getCostBasis()).isEqualByComparingTo(BigDecimal.valueOf(1250.0)); // -(buys - taxes - fees)
    assertThat(body.getPerformanceAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(-1250.0)); // net cash flow + current size absolute
    assertThat(body.getPerformanceRelative()).isEqualByComparingTo(BigDecimal.valueOf(-1.0)); // performance absolute / cost basis

    assertThat(body.getExtendedInternalRateOfReturn()).isNull(); // a single outflow and nothing back have no root
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isEqualByComparingTo("-1"); // 1250.0 put in, worth nothing at the end of its date
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isEqualByComparingTo("-1");
    assertThat(body.getFirstTransactionDate()).isEqualTo(LocalDate.of(2023, OCTOBER, 23)); // transaction 409
    assertThat(body.getValuationDate()).isEqualTo(TODAY); // shares still held
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      DELETE FROM HISTORICAL_SECURITY_PRICE
      WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Qualcomm');
      """)
  void getPositionPerformance_positionPerformancePortfolio_noSecurityIds_oneSecurityWithoutPrice_valuedAtZero() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT_NO_SECURITY_IDS, POSITION_PERFORMANCE_PORTFOLIO)))
        .andExpect(status().isOk()).andReturn();
    PositionPerformanceDto body =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PositionPerformanceDto.class);

    assertThat(body.getNetCashFlow()).isEqualByComparingTo(BigDecimal.valueOf(-3160.0)); // unaffected by the missing price
    assertThat(body.getCostBasis()).isEqualByComparingTo(BigDecimal.valueOf(12500.0)); // unaffected by the missing price

    // 20 x 126.76 (GOOGL) + 9 x 127.68 (GOOG); QCOM has no price
    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(3684.32));
    assertThat(body.getPerformanceAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(524.32)); // net cash flow + current size absolute
    assertThat(body.getPerformanceRelative()).isEqualByComparingTo(BigDecimal.valueOf(0.0419456)); // performance absolute / cost basis
    assertThat(body.getExtendedInternalRateOfReturn()).isCloseTo(new BigDecimal("0.0373664"), ACCURACY_ONE_MILLIONTH);
    // the BUY 409 loses its 1250.0 on its date
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("-0.0364761"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("-0.0095322"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  void getPositionPerformance_thermoFisher_completelySold_zeroCurrentSize() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, TMO);

    assertThat(body.getBuysGross()).isEqualByComparingTo(BigDecimal.valueOf(-6000.0)); // -(2500 + 3500)
    assertThat(body.getSellsGross()).isEqualByComparingTo(BigDecimal.valueOf(7400.0)); // 5550 + 1850
    assertThat(body.getDividendsGross()).isEqualByComparingTo(BigDecimal.valueOf(100.0)); // 60 + 40
    assertThat(body.getTaxes()).isEqualByComparingTo(BigDecimal.valueOf(-150.0)); // -(100 + 20 + 20 +10)
    assertThat(body.getFees()).isEqualByComparingTo(BigDecimal.valueOf(-100.0)); // -(25 + 25 + 30 + 20)
    assertThat(body.getNetCashFlow()).isEqualByComparingTo(BigDecimal.valueOf(1250.0)); // sum of lines above
    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(ZERO); // fully sold
    assertThat(body.getCostBasis()).isEqualByComparingTo(BigDecimal.valueOf(6250.0)); // -(buys - taxes - fees)
    assertThat(body.getPerformanceAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(1250.0)); // net cash flow + current size absolute
    assertThat(body.getPerformanceRelative()).isEqualByComparingTo(BigDecimal.valueOf(0.2)); // 1250.0 / 6250.0

    // the net values of transactions 412-417 alone
    assertThat(body.getExtendedInternalRateOfReturn()).isCloseTo(new BigDecimal("0.8463410"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getFirstTransactionDate()).isEqualTo(LocalDate.of(2024, JANUARY, 15)); // transaction 412
    assertThat(body.getValuationDate()).isEqualTo(LocalDate.of(2024, JUNE, 18)); // the final SELL 417

    // 2500/2525 * 7000/(2500 + 3525) * 7040/7000 * 7030/7000 * (1850 + 5420)/7000 * 1810/1850 - 1
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("0.1805781"), ACCURACY_ONE_MILLIONTH);
    // spread over the 155 days from transaction 412 to 417
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("0.4787262"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  void getPositionPerformance_thermoFisher_completeSellIsWayInThePast_sameRates() throws Exception {
    setToday(LocalDate.of(2030, DECEMBER, 31));

    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, TMO);

    assertThat(body.getValuationDate()).isEqualTo(LocalDate.of(2024, JUNE, 18)); // the final SELL 417
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("0.1805781"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("0.4787262"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO HISTORICAL_SECURITY_PRICE (SECURITY_ID, DATA_SOURCE_ID, PRICE, CURRENCY, DATE, CREATED_AT, UPDATED_AT)
      VALUES ((SELECT ID FROM SECURITY WHERE NAME = 'Thermo Fisher'), 101, 340, 'EUR', '2024-02-15', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      """)
  void getPositionPerformance_thermoFisher_priceTheDayBeforeABuy_buyMeetsThatPrice() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, TMO);

    // the 10 shares held grow from 2500 to 3400 before the BUY 413 puts in 3525: 2500/2525 * 3400/2500 * 7000/(3400 + 3525) * ...
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("0.3969180"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("1.1983065"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      DELETE FROM HISTORICAL_SECURITY_PRICE
      WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Thermo Fisher') AND DATE = '2024-01-15';
      INSERT INTO HISTORICAL_SECURITY_PRICE (SECURITY_ID, DATA_SOURCE_ID, PRICE, CURRENCY, DATE, CREATED_AT, UPDATED_AT)
      VALUES ((SELECT ID FROM SECURITY WHERE NAME = 'Thermo Fisher'), 101, 240, 'EUR', '2024-01-12', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      """)
  void getPositionPerformance_thermoFisher_priceOnlyBeforeFirstBuy_firstBuyMeetsThatPrice() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, TMO);

    // the 10 shares of BUY 412 are worth 2400 at the end of its date and the day before BUY 413: 2400/2525 * 7000/(2400 + 3525) * ...
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("0.1524834"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("0.3971374"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (2001, '2024-05-17', null, (SELECT ID FROM PORTFOLIO WHERE NAME = 'Position Performance'), (SELECT ID FROM SECURITY WHERE NAME = 'Thermo Fisher'), 'DIVIDEND', '20', null, '10', '110', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getPositionPerformance_thermoFisher_dividendBelowItsTax_moneyPutIn() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, TMO);

    // the DIVIDEND's -100 is put in at the start of its date, the SELL 416 paid out at its end: ... * (1850 + 5420)/(7000 + 100) * ...
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("0.1639503"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("0.4301161"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (2001, '2024-07-15', null, (SELECT ID FROM PORTFOLIO WHERE NAME = 'Position Performance'), (SELECT ID FROM SECURITY WHERE NAME = 'Thermo Fisher'), 'TAX', '5', null, '50', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getPositionPerformance_thermoFisher_taxAfterFinalSale_countsForFinalSale() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, TMO);

    assertThat(body.getValuationDate()).isEqualTo(LocalDate.of(2024, JULY, 15)); // the TAX
    // ... * (1810 - 50)/1850 - 1, nothing held on the TAX's date
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("0.1479655"), ACCURACY_ONE_MILLIONTH);
    // spread over the 182 days from transaction 412 to the TAX
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("0.3190743"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (2001, '2024-07-15', null, (SELECT ID FROM PORTFOLIO WHERE NAME = 'Position Performance'), (SELECT ID FROM SECURITY WHERE NAME = 'Thermo Fisher'), 'TAX', '5', null, '5000', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getPositionPerformance_thermoFisher_taxAfterFinalSaleBeyondProceeds_noYearlyRate() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, TMO);

    // ... * (1810 - 5000)/1850 - 1
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("-3.0806874"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isNull();
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (2001, '2024-06-17', null, (SELECT ID FROM PORTFOLIO WHERE NAME = 'Position Performance'), (SELECT ID FROM SECURITY WHERE NAME = 'Qualcomm'), 'SELL', '10', null, '1000', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO HISTORICAL_SECURITY_PRICE (SECURITY_ID, DATA_SOURCE_ID, PRICE, CURRENCY, DATE, CREATED_AT, UPDATED_AT)
      VALUES ((SELECT ID FROM SECURITY WHERE NAME = 'Qualcomm'), NULL, 100, 'EUR', '2024-06-17', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      """)
  void getPositionPerformance_qualcomm_completelySoldAtLoss_negativeRates() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, QCOM);

    assertThat(body.getValuationDate()).isEqualTo(LocalDate.of(2024, JUNE, 17)); // the SELL
    // the 10 shares bought for 1250 are worth 10 x 125 until the SELL pays out 1000: 1250/1250 * 1000/1250 - 1
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("-0.2"), ACCURACY_ONE_MILLIONTH);
    // spread over the 238 days from transaction 409 to the SELL
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("-0.2899716"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO HISTORICAL_SECURITY_PRICE (SECURITY_ID, DATA_SOURCE_ID, PRICE, CURRENCY, DATE, CREATED_AT, UPDATED_AT)
      VALUES ((SELECT ID FROM SECURITY WHERE NAME = 'Qualcomm'), 101, 100, 'EUR', '2024-06-17', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      """)
  void getPositionPerformance_qualcomm_heldAtLoss_negativeRates() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_PORTFOLIO, QCOM);

    assertThat(body.getValuationDate()).isEqualTo(TODAY); // shares still held
    // the 10 shares bought for 1250 are worth 10 x 100 today: 1250/1250 * 1000/1250 - 1
    assertThat(body.getTrueTimeWeightedRateOfReturn()).isCloseTo(new BigDecimal("-0.2"), ACCURACY_ONE_MILLIONTH);
    // spread over the 437 days from transaction 409 to today
    assertThat(body.getTrueTimeWeightedRateOfReturnAnnualized()).isCloseTo(new BigDecimal("-0.1701465"), ACCURACY_ONE_MILLIONTH);
  }

  @Test
  void getPositionPerformance_severalPortfolios_combinesThem() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(
        String.format("%d,%d", GROUPED_SECURITIES_PORTFOLIO, POSITION_PERFORMANCE_PORTFOLIO),
        String.format("%d,%d", GOOGL, GOOG));

    assertThat(body.getBuysGross()).isEqualByComparingTo(BigDecimal.valueOf(-10114.20)); // -4890.0 (portfolio 11) -5224.20 (portfolio 7)
    assertThat(body.getSellsGross()).isEqualByComparingTo(BigDecimal.valueOf(3905.64)); // 1800.0 (portfolio 11) + 2105.64 (portfolio 7)
    assertThat(body.getDividendsGross()).isEqualByComparingTo(BigDecimal.valueOf(40.0)); // 40.0 (portfolio 11); none in portfolio 7
    assertThat(body.getTaxes()).isEqualByComparingTo(BigDecimal.valueOf(-354.8)); // -60.0 (portfolio 11) + -294.8 (portfolio 7)
    assertThat(body.getFees()).isEqualByComparingTo(BigDecimal.valueOf(-54.95)); // -50.0 (portfolio 11) + -4.95 (portfolio 7)
    assertThat(body.getNetCashFlow()).isEqualByComparingTo(BigDecimal.valueOf(-6578.31)); // sum of lines above
    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(7912.52616)); // 3684.32 (portfolio 11: 20 x 126.76 GOOGL + 9 x
    // 127.68 GOOG) + 4228.20616 (portfolio 7: 20.866 x 126.76 GOOGL + 12.4 x 127.68 GOOG)
    assertThat(body.getCostBasis()).isEqualByComparingTo(BigDecimal.valueOf(10523.95)); // -(buys - taxes - fees)
    assertThat(body.getPerformanceAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(1334.21616)); // net cash flow + current size absolute
    assertThat(body.getPerformanceRelative()).isEqualByComparingTo(new BigDecimal("0.1267790287867198152784838392428698")); // 1334.21616 / 10523.95

    // the net values of both portfolios
    assertThat(body.getExtendedInternalRateOfReturn()).isCloseTo(new BigDecimal("0.0733575"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getFirstTransactionDate()).isEqualTo(LocalDate.of(2020, MARCH, 13)); // transaction 101 (portfolio 7)
    assertThat(body.getValuationDate()).isEqualTo(TODAY); // shares still held
  }

  @Test
  void getPositionPerformance_severalPortfolios_noSecurityIds_includesEverySecurityInEachPortfolio() throws Exception {
    MvcResult mvcResult = mockMvc.perform(get(String.format(ENDPOINT_NO_SECURITY_IDS,
            String.format("%d,%d", GROUPED_SECURITIES_PORTFOLIO, POSITION_PERFORMANCE_PORTFOLIO))))
        .andExpect(status().isOk()).andReturn();
    PositionPerformanceDto body =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PositionPerformanceDto.class);

    assertThat(body.getBuysGross()).isEqualByComparingTo(BigDecimal.valueOf(-20315.20)); // -12140.0 (portfolio 11) + -8175.20 (portfolio 7)
    assertThat(body.getSellsGross()).isEqualByComparingTo(BigDecimal.valueOf(11305.64)); // 9200.0 (portfolio 11) + 2105.64 (portfolio 7)
    assertThat(body.getDividendsGross()).isEqualByComparingTo(BigDecimal.valueOf(841.28)); // 140.0 (portfolio 11) + 701.28 (portfolio 7)
    assertThat(body.getTaxes()).isEqualByComparingTo(BigDecimal.valueOf(-680.14)); // -210.0 (portfolio 11) + -470.14 (portfolio 7)
    assertThat(body.getFees()).isEqualByComparingTo(BigDecimal.valueOf(-156.93)); // -150.0 (portfolio 11) + -6.93 (portfolio 7)
    assertThat(body.getNetCashFlow()).isEqualByComparingTo(BigDecimal.valueOf(-9005.35)); // sum of lines above
    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(12231.00116)); // 4934.32 (portfolio 11) + 7296.68116 (portfolio 7)
    assertThat(body.getCostBasis()).isEqualByComparingTo(BigDecimal.valueOf(21152.27)); // -(buys - taxes - fees)
    assertThat(body.getPerformanceAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(3225.65116)); // net cash flow + current size absolute
    assertThat(body.getPerformanceRelative()).isEqualByComparingTo(new BigDecimal("0.1524966899533714348389085426765071")); // 3225.65116 / 21152.27
  }

  @Test
  void getPositionPerformance_portfoliosHaveDifferentCurrencies_badRequest() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT, "4,5", GOOGL)))
        .andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPositionPerformance_unknownPortfolio_notFound() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT, "999999", GOOGL)))
        .andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPositionPerformance_unknownSecurity_notFound() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT, FIRST_PORTFOLIO, "999999")))
        .andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPositionPerformance_securityIdsEmpty_badRequest() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT, FIRST_PORTFOLIO, "")))
        .andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPositionPerformance_portfolioIdsNotSet_badRequest() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format("/portfolio-returns/position?securityIds=%s", GOOGL)))
        .andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  private void setToday(LocalDate today) {
    when(clock.instant()).thenReturn(today.atStartOfDay(ZONE).toInstant());
    when(clock.getZone()).thenReturn(ZONE);
  }

  private PositionPerformanceDto getPositionPerformance(long portfolioId, long securityId) throws Exception {
    return getPositionPerformance(String.valueOf(portfolioId), String.valueOf(securityId));
  }

  private PositionPerformanceDto getPositionPerformance(String portfolioIds, String securityIds) throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT, portfolioIds, securityIds)))
        .andExpect(status().isOk()).andReturn();
    return objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PositionPerformanceDto.class);
  }
}
