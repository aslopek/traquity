package de.as.traquity.depot.performance.position;

import static integration.Accuracy.ACCURACY_ONE_MILLIONTH;
import static integration.DepotIds.BUY_IN_ZERO;
import static integration.DepotIds.FIRST_DEPOT;
import static integration.DepotIds.GROUPED_SECURITIES_DEPOT;
import static integration.DepotIds.POSITION_PERFORMANCE_DEPOT;
import static integration.SecurityIds.GOOG;
import static integration.SecurityIds.GOOGL;
import static integration.SecurityIds.QCOM;
import static integration.SecurityIds.TMO;
import static java.math.BigDecimal.ZERO;
import static java.time.Month.FEBRUARY;
import static java.time.Month.JANUARY;
import static java.time.Month.JUNE;
import static java.time.Month.MARCH;
import static java.time.Month.OCTOBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.context.jdbc.SqlMergeMode.MergeMode.MERGE;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.depot.performance.api.model.PositionPerformanceDto;
import integration.DepotIds;
import integration.IntegrationTest;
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

  private static final String ENDPOINT = "/depot-performance/position?depotIds=%s&securityIds=%s";
  private static final String ENDPOINT_NO_SECURITY_IDS = "/depot-performance/position?depotIds=%s";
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
  void getPositionPerformance_positionPerformanceDepot_googl_ok() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_DEPOT, GOOGL);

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
  }

  @Test
  void getPositionPerformance_buyInZero_googl_performanceRelativeInfinite() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(BUY_IN_ZERO, GOOGL);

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
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      DELETE FROM HISTORICAL_SECURITY_PRICE
      WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Alphabet A');
      """)
  void getPositionPerformance_buyInZero_googl_noKnownPrice_noRate() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(BUY_IN_ZERO, GOOGL);

    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(ZERO); // share price not known (shares were 'free', no data source)
    assertThat(body.getExtendedInternalRateOfReturn()).isNull(); // a zero flow and a zero current size are solved by every rate
    assertThat(body.getFirstTransactionDate()).isEqualTo(LocalDate.of(2020, MARCH, 13)); // transaction 301
    assertThat(body.getValuationDate()).isEqualTo(TODAY); // shares still held
  }

  @Test
  void getPositionPerformance_positionPerformanceDepot_noSecurityIds_includesEverySecurity() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT_NO_SECURITY_IDS, POSITION_PERFORMANCE_DEPOT)))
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
  }

  @Test
  void getPositionPerformance_emptyDepot_zeroes() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(DepotIds.EMPTY_DEPOT, GOOGL);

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
    assertThat(body.getFirstTransactionDate()).isNull();
    assertThat(body.getValuationDate()).isNull();
  }

  @Test
  void getPositionPerformance_qualcomm_valuedOnFirstTransactionDate_noRate() throws Exception {
    setToday(LocalDate.of(2023, OCTOBER, 23)); // the date of the single BUY 409

    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_DEPOT, QCOM);

    assertThat(body.getExtendedInternalRateOfReturn()).isNull();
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
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_DEPOT, QCOM);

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
    assertThat(body.getFirstTransactionDate()).isEqualTo(LocalDate.of(2023, OCTOBER, 23)); // transaction 409
    assertThat(body.getValuationDate()).isEqualTo(TODAY); // shares still held
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      DELETE FROM HISTORICAL_SECURITY_PRICE
      WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Qualcomm');
      """)
  void getPositionPerformance_positionPerformanceDepot_noSecurityIds_oneSecurityWithoutPrice_valuedAtZero() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT_NO_SECURITY_IDS, POSITION_PERFORMANCE_DEPOT)))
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
  }

  @Test
  void getPositionPerformance_thermoFisher_completelySold_zeroCurrentSize() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(POSITION_PERFORMANCE_DEPOT, TMO);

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
  }

  @Test
  void getPositionPerformance_severalDepots_combinesThem() throws Exception {
    PositionPerformanceDto body = getPositionPerformance(
        String.format("%d,%d", GROUPED_SECURITIES_DEPOT, POSITION_PERFORMANCE_DEPOT),
        String.format("%d,%d", GOOGL, GOOG));

    assertThat(body.getBuysGross()).isEqualByComparingTo(BigDecimal.valueOf(-10114.20)); // -4890.0 (depot 11) -5224.20 (depot 7)
    assertThat(body.getSellsGross()).isEqualByComparingTo(BigDecimal.valueOf(3905.64)); // 1800.0 (depot 11) + 2105.64 (depot 7)
    assertThat(body.getDividendsGross()).isEqualByComparingTo(BigDecimal.valueOf(40.0)); // 40.0 (depot 11); none in depot 7
    assertThat(body.getTaxes()).isEqualByComparingTo(BigDecimal.valueOf(-354.8)); // -60.0 (depot 11) + -294.8 (depot 7)
    assertThat(body.getFees()).isEqualByComparingTo(BigDecimal.valueOf(-54.95)); // -50.0 (depot 11) + -4.95 (depot 7)
    assertThat(body.getNetCashFlow()).isEqualByComparingTo(BigDecimal.valueOf(-6578.31)); // sum of lines above
    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(7912.52616)); // 3684.32 (depot 11: 20 x 126.76 GOOGL + 9 x
    // 127.68 GOOG) + 4228.20616 (depot 7: 20.866 x 126.76 GOOGL + 12.4 x 127.68 GOOG)
    assertThat(body.getCostBasis()).isEqualByComparingTo(BigDecimal.valueOf(10523.95)); // -(buys - taxes - fees)
    assertThat(body.getPerformanceAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(1334.21616)); // net cash flow + current size absolute
    assertThat(body.getPerformanceRelative()).isEqualByComparingTo(new BigDecimal("0.1267790287867198152784838392428698")); // 1334.21616 / 10523.95

    // the net values of both depots
    assertThat(body.getExtendedInternalRateOfReturn()).isCloseTo(new BigDecimal("0.0733575"), ACCURACY_ONE_MILLIONTH);
    assertThat(body.getFirstTransactionDate()).isEqualTo(LocalDate.of(2020, MARCH, 13)); // transaction 101 (depot 7)
    assertThat(body.getValuationDate()).isEqualTo(TODAY); // shares still held
  }

  @Test
  void getPositionPerformance_severalDepots_noSecurityIds_includesEverySecurityInEachDepot() throws Exception {
    MvcResult mvcResult = mockMvc.perform(get(String.format(ENDPOINT_NO_SECURITY_IDS,
            String.format("%d,%d", GROUPED_SECURITIES_DEPOT, POSITION_PERFORMANCE_DEPOT))))
        .andExpect(status().isOk()).andReturn();
    PositionPerformanceDto body =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PositionPerformanceDto.class);

    assertThat(body.getBuysGross()).isEqualByComparingTo(BigDecimal.valueOf(-20315.20)); // -12140.0 (depot 11) + -8175.20 (depot 7)
    assertThat(body.getSellsGross()).isEqualByComparingTo(BigDecimal.valueOf(11305.64)); // 9200.0 (depot 11) + 2105.64 (depot 7)
    assertThat(body.getDividendsGross()).isEqualByComparingTo(BigDecimal.valueOf(841.28)); // 140.0 (depot 11) + 701.28 (depot 7)
    assertThat(body.getTaxes()).isEqualByComparingTo(BigDecimal.valueOf(-680.14)); // -210.0 (depot 11) + -470.14 (depot 7)
    assertThat(body.getFees()).isEqualByComparingTo(BigDecimal.valueOf(-156.93)); // -150.0 (depot 11) + -6.93 (depot 7)
    assertThat(body.getNetCashFlow()).isEqualByComparingTo(BigDecimal.valueOf(-9005.35)); // sum of lines above
    assertThat(body.getCurrentSizeAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(12231.00116)); // 4934.32 (depot 11) + 7296.68116 (depot 7)
    assertThat(body.getCostBasis()).isEqualByComparingTo(BigDecimal.valueOf(21152.27)); // -(buys - taxes - fees)
    assertThat(body.getPerformanceAbsolute()).isEqualByComparingTo(BigDecimal.valueOf(3225.65116)); // net cash flow + current size absolute
    assertThat(body.getPerformanceRelative()).isEqualByComparingTo(new BigDecimal("0.1524966899533714348389085426765071")); // 3225.65116 / 21152.27
  }

  @Test
  void getPositionPerformance_depotsHaveDifferentCurrencies_badRequest() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT, "4,5", GOOGL)))
        .andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPositionPerformance_unknownDepot_notFound() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT, "999999", GOOGL)))
        .andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPositionPerformance_unknownSecurity_notFound() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT, FIRST_DEPOT, "999999")))
        .andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPositionPerformance_securityIdsEmpty_badRequest() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT, FIRST_DEPOT, "")))
        .andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getPositionPerformance_depotIdsNotSet_badRequest() throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format("/depot-performance/position?securityIds=%s", GOOGL)))
        .andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  private void setToday(LocalDate today) {
    when(clock.instant()).thenReturn(today.atStartOfDay(ZONE).toInstant());
    when(clock.getZone()).thenReturn(ZONE);
  }

  private PositionPerformanceDto getPositionPerformance(long depotId, long securityId) throws Exception {
    return getPositionPerformance(String.valueOf(depotId), String.valueOf(securityId));
  }

  private PositionPerformanceDto getPositionPerformance(String depotIds, String securityIds) throws Exception {
    MvcResult mvcResult = mockMvc
        .perform(get(String.format(ENDPOINT, depotIds, securityIds)))
        .andExpect(status().isOk()).andReturn();
    return objectMapper.readValue(mvcResult.getResponse().getContentAsString(), PositionPerformanceDto.class);
  }
}
