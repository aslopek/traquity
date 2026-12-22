package de.as.traquity.portfolio.dividend;

import java.math.BigDecimal;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.context.jdbc.SqlMergeMode.MergeMode.MERGE;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.portfolio.dividend.api.model.DividendDto;
import de.as.traquity.portfolio.dividend.api.model.DividendYieldDto;
import de.as.traquity.portfolio.dividend.api.model.DividendsByMonthDto;
import de.as.traquity.portfolio.dividend.api.model.DividendsByQuarterDto;
import de.as.traquity.portfolio.dividend.api.model.DividendsByYearDto;
import de.as.traquity.portfolio.dividend.api.model.DividendsDto;
import integration.IntegrationTest;
import integration.SecurityIds;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Consumer;
import org.assertj.core.data.Offset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlMergeMode;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class DividendTest {

  private static final String ENDPOINT = "/portfolio-dividends";
  private static final Offset<Double> ACCURACY_ONE_THOUSANDTH = Offset.strictOffset(0.001);
  private static final Offset<Double> ACCURACY_ONE_HUNDREDTH = Offset.offset(0.01);
  private static final Offset<Double> PERCENTAGE_ACCURACY_ONE_THOUSANDTH = Offset.strictOffset(0.00001);
  private static final Offset<Double> PERCENTAGE_ACCURACY_ONE_HUNDREDTH = Offset.offset(0.0001);

  private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

  @Autowired
  private MockMvc mockMvc;

  @MockitoBean
  private Clock clock;

  @BeforeEach
  void beforeEach() {
    when(clock.instant()).thenReturn(Instant.parse("2023-12-31T12:00:00Z"));
    when(clock.getZone()).thenReturn(ZoneId.of("Europe/Berlin"));
  }

  @Test
  void getDividends_noPortfolios_badRequest() throws Exception {
    MvcResult mvcResult = mockMvc.perform(get(ENDPOINT)).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getDividends_emptyPortfolios_badRequest() throws Exception {
    MvcResult mvcResult =
        mockMvc.perform(get(String.format("%s?portfolioIds=", ENDPOINT))).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getDividends_portfoliosHaveDifferentCurrencies_badRequest() throws Exception {
    MvcResult mvcResult = getDividends("1,5", null).andExpect(status().isBadRequest()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getDividends_onePortfolio_specialDividendParameterNotSet_ok() throws Exception {
    MvcResult mvcResult = getDividends("1", null).andExpect(status().isOk()).andReturn();
    getDividendsForPortfolio1_noSpecialDividend(mvcResult);
  }

  @Test
  void getDividends_onePortfolio_specialDividendParameterFalse_ok() throws Exception {
    MvcResult mvcResult = getDividends("1", false).andExpect(status().isOk()).andReturn();
    getDividendsForPortfolio1_noSpecialDividend(mvcResult);
  }

  @Test
  void getDividends_onePortfolio_specialDividendParameterTrue_ok() throws Exception {
    MvcResult mvcResult = getDividends("1", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);
    List<Integer> years = dividends.getByYear().stream().map(DividendsByYearDto::getYear).toList();
    assertThat(years).containsExactlyElementsOf(List.of(2020, 2021, 2022, 2023, 2024));
    assertThat(dividends.getByYear().get(0).getSumGross().doubleValue()).isCloseTo(0.28, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(0).getSumNet().doubleValue()).isCloseTo(0.21, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumGross().doubleValue()).isCloseTo(2.09, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumNet().doubleValue()).isCloseTo(1.57, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumGross().doubleValue()).isCloseTo(0.78, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumNet().doubleValue()).isCloseTo(0.59, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumGross().doubleValue()).isCloseTo(45.06, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumNet().doubleValue()).isCloseTo(33.49, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(4).getSumGross().doubleValue()).isCloseTo(8.64, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(4).getSumNet().doubleValue()).isCloseTo(6.36, ACCURACY_ONE_THOUSANDTH);

    for (int year : years) {
      verifyPlausibility(dividends, year);
    }

    assertThat(dividends.getDividendYield()).extracting(DividendYieldDto::getDisplayName).containsExactly("Nvidia", "LVMH");
    // the Nvidia special dividend (transaction 32) is paid after the trailing twelve months
    verifyNoTrailingTwelveMonthsIncome(dividends.getDividendYield().get(0));

    // the regular (transaction 26) and the special dividend (transaction 31)
    DividendYieldDto lvmh = dividends.getDividendYield().get(1);
    verifyNoEstimates(lvmh);
    assertThat(lvmh.getTtmIncomeGross()).isEqualByComparingTo("45.06");
    assertThat(lvmh.getTtmIncomeNet()).isEqualByComparingTo("33.49");
    // 45.06 / (4.25 * 1791.38 / 2.55)
    assertThat(lvmh.getTtmCurrentYieldGross().doubleValue()).isCloseTo(0.015092, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(lvmh.getTtmCurrentYieldNet().doubleValue()).isCloseTo(0.011217, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    // 45.06 / 3095.11
    assertThat(lvmh.getTtmYieldOnCostGross().doubleValue()).isCloseTo(0.014558, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(lvmh.getTtmYieldOnCostNet().doubleValue()).isCloseTo(0.010820, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  void getDividends_twoPortfolios_specialDividendParameterNotSet_ok() throws Exception {
    MvcResult mvcResult = getDividends("1,2", null).andExpect(status().isOk()).andReturn();
    getDividendsForPortfolio1And2_noSpecialDividend(mvcResult);
  }

  @Test
  void getDividends_twoPortfolios_specialDividendParameterFalse_ok() throws Exception {
    MvcResult mvcResult = getDividends("1,2", false).andExpect(status().isOk()).andReturn();
    getDividendsForPortfolio1And2_noSpecialDividend(mvcResult);
  }

  @Test
  void getDividends_twoPortfolios_specialDividendParameterTrue_ok() throws Exception {
    MvcResult mvcResult = getDividends("1,2", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);
    List<Integer> years = dividends.getByYear().stream().map(DividendsByYearDto::getYear).toList();
    assertThat(years).containsExactlyElementsOf(List.of(2020, 2021, 2022, 2023, 2024));
    assertThat(dividends.getByYear().get(0).getSumGross().doubleValue()).isCloseTo(0.28, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(0).getSumNet().doubleValue()).isCloseTo(0.21, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumGross().doubleValue()).isCloseTo(15.28, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumNet().doubleValue()).isCloseTo(14.73, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumGross().doubleValue()).isCloseTo(63.48, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumNet().doubleValue()).isCloseTo(63.26, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumGross().doubleValue()).isCloseTo(120.06, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumNet().doubleValue()).isCloseTo(108.49, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(4).getSumGross().doubleValue()).isCloseTo(8.64, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(4).getSumNet().doubleValue()).isCloseTo(6.36, ACCURACY_ONE_THOUSANDTH);

    for (int year : years) {
      verifyPlausibility(dividends, year);
    }
  }

  @Test
  void getDividends_withSecurityGroups_grouped_ok() throws Exception {
    MvcResult mvcResult = getDividends("7", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);
    List<Integer> years = dividends.getByYear().stream().map(DividendsByYearDto::getYear).toList();
    assertThat(years).containsExactlyElementsOf(List.of(2020, 2021, 2022, 2023));
    assertThat(dividends.getByYear().get(0).getSumGross().doubleValue()).isCloseTo(130.77, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(0).getSumNet().doubleValue()).isCloseTo(98.07, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumGross().doubleValue()).isCloseTo(130.77, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumNet().doubleValue()).isCloseTo(98.07, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumGross().doubleValue()).isCloseTo(203.67, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumNet().doubleValue()).isCloseTo(152.75, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumGross().doubleValue()).isCloseTo(236.07, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumNet().doubleValue()).isCloseTo(177.05, ACCURACY_ONE_THOUSANDTH);

    for (DividendsByYearDto byYear : dividends.getByYear()) {
      assertThat(byYear.getDividends()).hasSize(1);
      assertThat(byYear.getDividends().get(0).getSecurityIds()).containsExactlyInAnyOrder(SecurityIds.VW_VZ,
          SecurityIds.VW_STAMM);
      assertThat(byYear.getDividends().get(0).getSecurityGroupId()).isEqualTo(1);
      assertThat(byYear.getDividends().get(0).getDisplayName()).isEqualTo("Volkswagen");
    }

    assertThat(dividends.getDividendYield()).hasSize(1);
    DividendYieldDto dividendYield = dividends.getDividendYield().get(0);
    assertThat(dividendYield.getSecurityIds()).containsExactlyInAnyOrder(SecurityIds.VW_VZ, SecurityIds.VW_STAMM);
    assertThat(dividendYield.getSecurityGroupId()).isEqualTo(1);
    assertThat(dividendYield.getDisplayName()).isEqualTo("Volkswagen");
    /*
     * Due to the changes in the Volkswagen's dividend payment dates, the automatic detection for regular
     * dividend payments per year wrongly assumes two payments per year. This is accounted for in the following
     * assertions.
     */
    double expectedEstimatedPaymentGross = 236.07;
    double expectedEstimatedPaymentNet = 177.05;
    double expectedCurrentYieldGross = 0.0769;
    double expectedCurrentYieldNet = 0.0577;
    double expectedYieldOnCostGross = 0.0800;
    double expectedYieldOnCostNet = 0.0600;

    assertThat(dividendYield.getRegularDividendPaymentsPerYear()).isEqualTo(2);
    assertThat(dividendYield.getEstimatedPaymentGross().doubleValue()).isCloseTo(2 * expectedEstimatedPaymentGross,
        ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getEstimatedPaymentNet().doubleValue()).isCloseTo(2 * expectedEstimatedPaymentNet,
        ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getCurrentYieldGross().doubleValue()).isCloseTo(2 * expectedCurrentYieldGross,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getCurrentYieldNet().doubleValue()).isCloseTo(2 * expectedCurrentYieldNet,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getYieldOnCostGross().doubleValue()).isCloseTo(2 * expectedYieldOnCostGross,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getYieldOnCostNet().doubleValue()).isCloseTo(2 * expectedYieldOnCostNet,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    // the 2023 dividends make up the trailing twelve months, against the same current value and purchase value
    verifyTrailingTwelveMonths(dividendYield, expectedEstimatedPaymentGross, expectedEstimatedPaymentNet, expectedCurrentYieldGross,
        expectedCurrentYieldNet, expectedYieldOnCostGross, expectedYieldOnCostNet);
  }

  @Test
  void getDividends_withSecurityGroups_ungrouped_ok() throws Exception {
    MvcResult mvcResult = getDividends("8", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);
    List<Integer> years = dividends.getByYear().stream().map(DividendsByYearDto::getYear).toList();
    assertThat(years).containsExactlyElementsOf(List.of(2020, 2021, 2022, 2023));
    assertThat(dividends.getByYear().get(0).getSumGross().doubleValue()).isCloseTo(43.74, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(0).getSumNet().doubleValue()).isCloseTo(32.8, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumGross().doubleValue()).isCloseTo(43.74, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumNet().doubleValue()).isCloseTo(32.8, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumGross().doubleValue()).isCloseTo(68.04, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumNet().doubleValue()).isCloseTo(51.03, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumGross().doubleValue()).isCloseTo(78.84, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumNet().doubleValue()).isCloseTo(59.13, ACCURACY_ONE_THOUSANDTH);

    for (DividendsByYearDto byYear : dividends.getByYear()) {
      assertThat(byYear.getDividends()).hasSize(1);
      assertThat(byYear.getDividends().get(0).getSecurityIds()).isEqualTo(List.of(SecurityIds.VW_VZ));
      assertThat(byYear.getDividends().get(0).getSecurityGroupId()).isEqualTo(1);
      assertThat(byYear.getDividends().get(0).getDisplayName()).isEqualTo("Volkswagen VZ");
    }

    for (int year : years) {
      verifyPlausibility(dividends, year);
    }

    assertThat(dividends.getDividendYield()).hasSize(1);
    DividendYieldDto dividendYield = dividends.getDividendYield().get(0);
    assertThat(dividendYield.getSecurityIds()).isEqualTo(List.of(SecurityIds.VW_VZ));
    assertThat(dividendYield.getSecurityGroupId()).isEqualTo(1);
    assertThat(dividendYield.getDisplayName()).isEqualTo("Volkswagen VZ");
    /*
     * Due to the changes in the Volkswagen's dividend payment dates, the automatic detection for regular
     * dividend payments per year wrongly assumes two payments per year. This is accounted for in the following
     * assertions.
     */
    double expectedEstimatedPaymentGross = 78.84;
    double expectedEstimatedPaymentNet = 59.13;
    double expectedCurrentYieldGross = 0.0784;
    double expectedCurrentYieldNet = 0.0588;
    double expectedYieldOnCostGross = 0.0886;
    double expectedYieldOnCostNet = 0.0664;

    assertThat(dividendYield.getRegularDividendPaymentsPerYear()).isEqualTo(2);
    assertThat(dividendYield.getEstimatedPaymentGross().doubleValue()).isCloseTo(2 * expectedEstimatedPaymentGross,
        ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getEstimatedPaymentNet().doubleValue()).isCloseTo(2 * expectedEstimatedPaymentNet,
        ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getCurrentYieldGross().doubleValue()).isCloseTo(2 * expectedCurrentYieldGross,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getCurrentYieldNet().doubleValue()).isCloseTo(2 * expectedCurrentYieldNet,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getYieldOnCostGross().doubleValue()).isCloseTo(2 * expectedYieldOnCostGross,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getYieldOnCostNet().doubleValue()).isCloseTo(2 * expectedYieldOnCostNet,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    // the 2023 dividends make up the trailing twelve months, against the same current value and purchase value
    verifyTrailingTwelveMonths(dividendYield, expectedEstimatedPaymentGross, expectedEstimatedPaymentNet, expectedCurrentYieldGross,
        expectedCurrentYieldNet, expectedYieldOnCostGross, expectedYieldOnCostNet);
  }

  @Test
  void getDividends_withSecurityGroups_consolidateGroupsAndPortfolios_ok() throws Exception {
    MvcResult mvcResult = getDividends("7,8", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);
    List<Integer> years = dividends.getByYear().stream().map(DividendsByYearDto::getYear).toList();
    assertThat(years).containsExactlyElementsOf(List.of(2020, 2021, 2022, 2023));
    assertThat(dividends.getByYear().get(0).getSumGross().doubleValue()).isCloseTo(174.51, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(0).getSumNet().doubleValue()).isCloseTo(130.87, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumGross().doubleValue()).isCloseTo(174.51, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumNet().doubleValue()).isCloseTo(130.87, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumGross().doubleValue()).isCloseTo(271.71, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumNet().doubleValue()).isCloseTo(203.78, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumGross().doubleValue()).isCloseTo(314.91, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumNet().doubleValue()).isCloseTo(236.18, ACCURACY_ONE_THOUSANDTH);

    for (DividendsByYearDto byYear : dividends.getByYear()) {
      assertThat(byYear.getDividends()).hasSize(1);
      assertThat(byYear.getDividends().get(0).getSecurityIds()).containsExactlyInAnyOrder(SecurityIds.VW_VZ,
          SecurityIds.VW_STAMM);
      assertThat(byYear.getDividends().get(0).getSecurityGroupId()).isEqualTo(1);
      assertThat(byYear.getDividends().get(0).getDisplayName()).isEqualTo("Volkswagen");
    }

    assertThat(dividends.getDividendYield()).hasSize(1);
    DividendYieldDto dividendYield = dividends.getDividendYield().get(0);
    assertThat(dividendYield.getSecurityIds()).containsExactlyInAnyOrder(SecurityIds.VW_VZ, SecurityIds.VW_STAMM);
    assertThat(dividendYield.getSecurityGroupId()).isEqualTo(1);
    assertThat(dividendYield.getDisplayName()).isEqualTo("Volkswagen");
    /*
     * Due to the changes in the Volkswagen's dividend payment dates, the automatic detection for regular
     * dividend payments per year wrongly assumes two payments per year. This is accounted for in the following
     * assertions.
     */
    double expectedEstimatedPaymentGross = 314.91;
    double expectedEstimatedPaymentNet = 236.18;
    double expectedCurrentYieldGross = 0.0773;
    double expectedCurrentYieldNet = 0.0580;
    double expectedYieldOnCostGross = 0.0820;
    double expectedYieldOnCostNet = 0.0615;

    assertThat(dividendYield.getRegularDividendPaymentsPerYear()).isEqualTo(2);
    assertThat(dividendYield.getEstimatedPaymentGross().doubleValue()).isCloseTo(2 * expectedEstimatedPaymentGross,
        ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getEstimatedPaymentNet().doubleValue()).isCloseTo(2 * expectedEstimatedPaymentNet,
        ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getCurrentYieldGross().doubleValue()).isCloseTo(2 * expectedCurrentYieldGross,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getCurrentYieldNet().doubleValue()).isCloseTo(2 * expectedCurrentYieldNet,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getYieldOnCostGross().doubleValue()).isCloseTo(2 * expectedYieldOnCostGross,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getYieldOnCostNet().doubleValue()).isCloseTo(2 * expectedYieldOnCostNet,
        PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    // the 2023 dividends make up the trailing twelve months, against the same current value and purchase value
    verifyTrailingTwelveMonths(dividendYield, expectedEstimatedPaymentGross, expectedEstimatedPaymentNet, expectedCurrentYieldGross,
        expectedCurrentYieldNet, expectedYieldOnCostGross, expectedYieldOnCostNet);
  }

  /**
   * GIVEN: Dividend transactions exist for securities of a security group<br>
   * AND: Dividend transaction exists for security, where {@code security.id == securityGroup.id}<br>
   * WHEN: Calling GET dividends endpoint<br>
   * THEN: Dividends of the grouped securities and the security with {@code security.id == securityGroup.id} are NOT
   * consolidated
   */
  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'Bug', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (1001, '2024-06-17', null, 100, 2, 'DIVIDEND', '1', null, '0.23', '0.03', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1002, '2024-06-18', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Alphabet A'), 'DIVIDEND', '1', null, '0.19', '0.03', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1003, '2024-06-18', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Alphabet C'), 'DIVIDEND', '2', null, '0.38', '0.06', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void dividend_securityGroupIdAndSecurityIdEqual_noConsolidation() throws Exception {
    MvcResult mvcResult = getDividends("100", true).andExpect(status().isOk()).andReturn();
    DividendsDto responseBody =
        objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    /* Identifies both the security group and the security for which dividend transactions exist. */
    final long ambiguousId = 2;

    Consumer<List<DividendDto>> verifyDividends = dividends -> {
      assertThat(dividends).hasSize(2);
      assertThat(dividends.get(0).getSecurityGroupId()).isNull();
      assertThat(dividends.get(0).getSecurityIds()).hasSize(1);
      assertThat(dividends.get(0).getSecurityIds().get(0)).isEqualTo(ambiguousId);
      assertThat(dividends.get(1).getSecurityGroupId()).isEqualTo(ambiguousId);
      assertThat(dividends.get(1).getSecurityIds()).hasSize(2);
      assertThat(dividends.get(1).getSecurityIds()).containsExactlyInAnyOrder(SecurityIds.GOOGL, SecurityIds.GOOG);
    };

    List<DividendsByYearDto> byYear = responseBody.getByYear();
    assertThat(byYear).hasSize(1); // only 2024
    assertThat(byYear.get(0).getYear()).isEqualTo(2024);
    assertThat(byYear.get(0).getSumGross()).isEqualByComparingTo(BigDecimal.valueOf(0.8));
    assertThat(byYear.get(0).getSumNet()).isEqualByComparingTo(BigDecimal.valueOf(0.68));
    verifyDividends.accept(byYear.get(0).getDividends());

    List<DividendsByQuarterDto> byQuarter = responseBody.getByQuarter();
    assertThat(byQuarter).hasSize(4); // all four quarters of 2024
    assertThat(byQuarter.get(1).getQuarter()).isEqualTo(2);
    assertThat(byQuarter.get(1).getSumGross()).isEqualByComparingTo(BigDecimal.valueOf(0.8));
    assertThat(byQuarter.get(1).getSumNet()).isEqualByComparingTo(BigDecimal.valueOf(0.68));
    assertThat(byQuarter.get(1).getDividends()).hasSize(2);
    verifyDividends.accept(byQuarter.get(1).getDividends());

    List<DividendsByMonthDto> byMonth = responseBody.getByMonth();
    assertThat(byMonth).hasSize(12); // all twelve months of 2024
    assertThat(byMonth.get(5).getMonth()).isEqualTo(6);
    assertThat(byMonth.get(5).getSumGross()).isEqualByComparingTo(BigDecimal.valueOf(0.8));
    assertThat(byMonth.get(5).getSumNet()).isEqualByComparingTo(BigDecimal.valueOf(0.68));
    assertThat(byMonth.get(5).getDividends()).hasSize(2);
    verifyDividends.accept(byMonth.get(5).getDividends());
  }

  /**
   * GIVEN: A position with a purchase value and a current value of zero<br>
   * AND: Its three dividends paid in the trailing twelve months<br>
   * WHEN: Calling GET dividends endpoint<br>
   * THEN: Its estimated and trailing twelve months yields are absent, meaning infinite
   */
  @Test
  void getDividends_positionPurchaseValueAndCurrentValueZero_yieldsInfinite() throws Exception {
    todayIs("2024-04-30");

    MvcResult mvcResult = getDividends("14", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).hasSize(1);
    DividendYieldDto dividendYield = dividends.getDividendYield().getFirst();
    assertThat(dividendYield.getSecurityIds()).containsExactly(SecurityIds.O);
    assertThat(dividendYield.getSecurityGroupId()).isNull();
    assertThat(dividendYield.getDisplayName()).isEqualTo("Realty Income");
    assertThat(dividendYield.getRegularDividendPaymentsPerYear()).isEqualTo(12);
    assertThat(dividendYield.getEstimatedPaymentGross()).isEqualByComparingTo("12"); // 12 * 1
    assertThat(dividendYield.getEstimatedPaymentNet()).isEqualByComparingTo("9"); // 12 * (1 - 0.25)
    assertThat(dividendYield.getCurrentYieldGross()).isNull();
    assertThat(dividendYield.getCurrentYieldNet()).isNull();
    assertThat(dividendYield.getYieldOnCostGross()).isNull();
    assertThat(dividendYield.getYieldOnCostNet()).isNull();
    assertThat(dividendYield.getTtmIncomeGross()).isEqualByComparingTo("3"); // 3 * 1
    assertThat(dividendYield.getTtmIncomeNet()).isEqualByComparingTo("2.25"); // 3 * (1 - 0.25)
    assertThat(dividendYield.getTtmCurrentYieldGross()).isNull();
    assertThat(dividendYield.getTtmCurrentYieldNet()).isNull();
    assertThat(dividendYield.getTtmYieldOnCostGross()).isNull();
    assertThat(dividendYield.getTtmYieldOnCostNet()).isNull();
  }

  /**
   * GIVEN: A position with a purchase value and a current value of zero<br>
   * AND: None of its dividends paid in the trailing twelve months<br>
   * WHEN: Calling GET dividends endpoint<br>
   * THEN: Its trailing twelve months income and yields are zero
   */
  @Test
  void getDividends_positionPurchaseValueAndCurrentValueZero_noDividendsInTrailingTwelveMonths_ttmYieldsZero() throws Exception {
    MvcResult mvcResult = getDividends("14", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).hasSize(1);
    DividendYieldDto dividendYield = dividends.getDividendYield().getFirst();
    assertThat(dividendYield.getDisplayName()).isEqualTo("Realty Income");
    verifyNoTrailingTwelveMonthsIncome(dividendYield);
  }

  /**
   * GIVEN: A held security with dividends paid one year before today, the day after, today and the day after today<br>
   * WHEN: Calling GET dividends endpoint<br>
   * THEN: Its trailing twelve months income sums the dividends paid the day after one year before today and today
   */
  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (1001, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1002, '2023-06-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1003, '2023-06-16', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '2', '0.3', '0.1', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1004, '2024-06-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '4', '0.6', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1005, '2024-06-16', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '8', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getDividends_dividendsAroundTrailingTwelveMonths_onlyThoseInsideSummed() throws Exception {
    todayIs("2024-06-15");

    MvcResult mvcResult = getDividends("100", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).hasSize(1);
    DividendYieldDto dividendYield = dividends.getDividendYield().getFirst();
    assertThat(dividendYield.getDisplayName()).isEqualTo("Diageo");
    assertThat(dividendYield.getTtmIncomeGross()).isEqualByComparingTo("6"); // 2 + 4
    assertThat(dividendYield.getTtmIncomeNet()).isEqualByComparingTo("5"); // (2 - 0.3 - 0.1) + (4 - 0.6)
  }

  /**
   * GIVEN: A held security with a purchase value, a different current value and dividends paid in the trailing twelve months<br>
   * WHEN: Calling GET dividends endpoint<br>
   * THEN: Its trailing twelve months yields are the income divided by the current value and by the purchase value
   */
  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (1001, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'BUY', '10', null, '200', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1002, '2023-03-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '5', '1', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1003, '2023-09-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '5', '1', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO HISTORICAL_SECURITY_PRICE(SECURITY_ID, DATA_SOURCE_ID, PRICE, CURRENCY, DATE, CREATED_AT, UPDATED_AT)
      VALUES ((SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), NULL, '25', 'EUR', '2023-12-01', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      """)
  void getDividends_dividendsInTrailingTwelveMonths_ttmYieldsAgainstValueAndPurchaseValue() throws Exception {
    MvcResult mvcResult = getDividends("100", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).hasSize(1);
    DividendYieldDto dividendYield = dividends.getDividendYield().getFirst();
    assertThat(dividendYield.getDisplayName()).isEqualTo("Diageo");
    assertThat(dividendYield.getTtmIncomeGross()).isEqualByComparingTo("10");
    assertThat(dividendYield.getTtmIncomeNet()).isEqualByComparingTo("8");
    assertThat(dividendYield.getTtmCurrentYieldGross()).isEqualByComparingTo("0.04"); // 10 / (10 * 25)
    assertThat(dividendYield.getTtmCurrentYieldNet()).isEqualByComparingTo("0.032"); // 8 / (10 * 25)
    assertThat(dividendYield.getTtmYieldOnCostGross()).isEqualByComparingTo("0.05"); // 10 / 200
    assertThat(dividendYield.getTtmYieldOnCostNet()).isEqualByComparingTo("0.04"); // 8 / 200
  }

  /**
   * GIVEN: A held security without dividends<br>
   * AND: A held security with a dividend<br>
   * WHEN: Calling GET dividends endpoint<br>
   * THEN: Only the security with a dividend has an entry
   */
  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (1001, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1002, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Realty Income'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1003, '2023-06-01', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Realty Income'), 'DIVIDEND', '10', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getDividends_heldSecurityWithoutDividends_noEntry() throws Exception {
    MvcResult mvcResult = getDividends("100", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).extracting(DividendYieldDto::getDisplayName).containsExactly("Realty Income");
  }

  /**
   * GIVEN: A held security whose only dividend is a special dividend<br>
   * WHEN: Calling GET dividends endpoint, special dividends excluded<br>
   * THEN: The security has no entry
   */
  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (1001, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1002, '2023-06-01', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'SPECIAL_DIVIDEND', '10', null, '5', '1', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getDividends_onlySpecialDividend_specialDividendParameterFalse_noEntry() throws Exception {
    MvcResult mvcResult = getDividends("100", false).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).isEmpty();
  }

  /**
   * GIVEN: A held security whose only dividend is a special dividend<br>
   * WHEN: Calling GET dividends endpoint, special dividends included<br>
   * THEN: The security has an entry without estimates<br>
   * AND: The special dividend makes up its trailing twelve months income
   */
  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (1001, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1002, '2023-06-01', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'SPECIAL_DIVIDEND', '10', null, '5', '1', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getDividends_onlySpecialDividend_specialDividendParameterTrue_entryWithoutEstimates() throws Exception {
    MvcResult mvcResult = getDividends("100", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).hasSize(1);
    DividendYieldDto dividendYield = dividends.getDividendYield().getFirst();
    assertThat(dividendYield.getDisplayName()).isEqualTo("Diageo");
    verifyNoEstimates(dividendYield);
    assertThat(dividendYield.getTtmIncomeGross()).isEqualByComparingTo("5");
    assertThat(dividendYield.getTtmIncomeNet()).isEqualByComparingTo("4");
  }

  /**
   * GIVEN: A security sold completely after a dividend paid in the trailing twelve months<br>
   * WHEN: Calling GET dividends endpoint<br>
   * THEN: The security has no entry
   */
  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (1001, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1002, '2023-06-01', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '5', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1003, '2023-09-01', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'SELL', '10', null, '150', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getDividends_securitySold_noEntry() throws Exception {
    MvcResult mvcResult = getDividends("100", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).isEmpty();
  }

  /**
   * GIVEN: A held security with three regular dividends, 50 days apart each<br>
   * WHEN: Calling GET dividends endpoint<br>
   * THEN: Its entry has no estimates<br>
   * AND: Its trailing twelve months income sums the three dividends
   */
  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (1001, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1002, '2023-01-10', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1003, '2023-03-01', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1004, '2023-04-20', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getDividends_regularDividendsWithoutRhythm_entryWithoutEstimates() throws Exception {
    MvcResult mvcResult = getDividends("100", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).hasSize(1);
    DividendYieldDto dividendYield = dividends.getDividendYield().getFirst();
    assertThat(dividendYield.getDisplayName()).isEqualTo("Diageo");
    verifyNoEstimates(dividendYield);
    assertThat(dividendYield.getTtmIncomeGross()).isEqualByComparingTo("3");
    assertThat(dividendYield.getTtmIncomeNet()).isEqualByComparingTo("3");
  }

  /**
   * GIVEN: A held security with monthly regular dividends<br>
   * AND: A special dividend paid after the latest regular one<br>
   * WHEN: Calling GET dividends endpoint, special dividends included<br>
   * THEN: The estimates are based on the latest regular dividend<br>
   * AND: The trailing twelve months income includes the special dividend
   */
  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (1001, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1002, '2023-10-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '2', '0.5', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1003, '2023-11-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '2', '0.5', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1004, '2023-12-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '2', '0.5', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1005, '2023-12-20', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'SPECIAL_DIVIDEND', '10', null, '10', '1', null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getDividends_specialDividendAfterRegularDividends_estimatesFromRegularDividendsOnly() throws Exception {
    MvcResult mvcResult = getDividends("100", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).hasSize(1);
    DividendYieldDto dividendYield = dividends.getDividendYield().getFirst();
    assertThat(dividendYield.getDisplayName()).isEqualTo("Diageo");
    assertThat(dividendYield.getRegularDividendPaymentsPerYear()).isEqualTo(12);
    assertThat(dividendYield.getEstimatedPaymentGross()).isEqualByComparingTo("24"); // 12 * 2
    assertThat(dividendYield.getEstimatedPaymentNet()).isEqualByComparingTo("18"); // 12 * (2 - 0.5)
    assertThat(dividendYield.getCurrentYieldGross()).isEqualByComparingTo("0.24"); // 24 / 100, no price exists
    assertThat(dividendYield.getCurrentYieldNet()).isEqualByComparingTo("0.18");
    assertThat(dividendYield.getYieldOnCostGross()).isEqualByComparingTo("0.24"); // 24 / 100
    assertThat(dividendYield.getYieldOnCostNet()).isEqualByComparingTo("0.18");
    assertThat(dividendYield.getTtmIncomeGross()).isEqualByComparingTo("16"); // 3 * 2 + 10
    assertThat(dividendYield.getTtmIncomeNet()).isEqualByComparingTo("13.5"); // 3 * (2 - 0.5) + (10 - 1)
  }

  /**
   * GIVEN: Held securities with a payment rhythm: one with a purchase value of zero, two with different yields on cost<br>
   * AND: Held securities without a payment rhythm: one with a purchase value of zero, two with different trailing twelve months yields on
   * cost<br>
   * WHEN: Calling GET dividends endpoint<br>
   * THEN: The entries with a payment rhythm come first, the infinite yield on cost first, the rest by yield on cost descending<br>
   * AND: The entries without a payment rhythm follow, the infinite trailing twelve months yield on cost first, the rest by it
   * descending
   */
  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (1001, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Realty Income'), 'BUY', '1', null, '0', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1002, '2023-10-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Realty Income'), 'DIVIDEND', '1', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1003, '2023-11-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Realty Income'), 'DIVIDEND', '1', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1004, '2023-12-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Realty Income'), 'DIVIDEND', '1', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              --
              (1011, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Pembina Pipeline'), 'BUY', '10', null, '1000', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1012, '2023-10-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Pembina Pipeline'), 'DIVIDEND', '10', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1013, '2023-11-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Pembina Pipeline'), 'DIVIDEND', '10', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1014, '2023-12-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Pembina Pipeline'), 'DIVIDEND', '10', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              --
              (1021, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1022, '2023-10-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '2', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1023, '2023-11-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '2', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1024, '2023-12-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '2', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              --
              (1031, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Delek Group'), 'BUY', '1', null, '0', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1032, '2023-06-01', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Delek Group'), 'DIVIDEND', '1', null, '5', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              --
              (1041, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Gladstone Land'), 'BUY', '10', null, '1000', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1042, '2023-06-01', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Gladstone Land'), 'DIVIDEND', '10', null, '10', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              --
              (1051, '2023-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'LTC Properties'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1052, '2023-06-01', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'LTC Properties'), 'DIVIDEND', '10', null, '10', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getDividends_entriesWithAndWithoutRhythm_orderedByYieldOnCost() throws Exception {
    MvcResult mvcResult = getDividends("100", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).extracting(DividendYieldDto::getDisplayName).containsExactly(
        "Realty Income", // rhythm, infinite yield on cost
        "Diageo", // rhythm, 24 / 100
        "Pembina Pipeline", // rhythm, 12 / 1000
        "Delek Group", // no rhythm, infinite trailing twelve months yield on cost
        "LTC Properties", // no rhythm, 10 / 100
        "Gladstone Land"); // no rhythm, 10 / 1000
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
             (101, 'D2', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (1001, '2024-01-02', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1002, '2024-02-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '2', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1003, '2024-03-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '2', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1004, '2024-04-15', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Diageo'), 'DIVIDEND', '10', null, '2', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              --
              (1005, '2024-01-02', null, 101, (SELECT ID FROM SECURITY WHERE NAME = 'Realty Income'), 'BUY', '1', null, '0', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1006, '2024-02-15', null, 101, (SELECT ID FROM SECURITY WHERE NAME = 'Realty Income'), 'DIVIDEND', '1', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1007, '2024-03-15', null, 101, (SELECT ID FROM SECURITY WHERE NAME = 'Realty Income'), 'DIVIDEND', '1', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (1008, '2024-04-15', null, 101, (SELECT ID FROM SECURITY WHERE NAME = 'Realty Income'), 'DIVIDEND', '1', null, '1', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  void getDividends_positionPurchaseValueZeroAndPositionPurchaseValuePositive_bothYieldsReturned() throws Exception {
    MvcResult mvcResult = getDividends("100,101", true).andExpect(status().isOk()).andReturn();
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);

    assertThat(dividends.getDividendYield()).extracting(DividendYieldDto::getDisplayName)
        .containsExactlyInAnyOrder("Diageo", "Realty Income");

    DividendYieldDto positivePurchaseValue = yieldOf(dividends, "Diageo");
    assertThat(positivePurchaseValue.getEstimatedPaymentGross()).isEqualByComparingTo("24"); // 12 * 2
    assertThat(positivePurchaseValue.getYieldOnCostGross()).isEqualByComparingTo("0.24"); // 24 / 100

    DividendYieldDto zeroPurchaseValue = yieldOf(dividends, "Realty Income");
    assertThat(zeroPurchaseValue.getEstimatedPaymentGross()).isEqualByComparingTo("12"); // 12 * 1
    assertThat(zeroPurchaseValue.getYieldOnCostGross()).isNull();
  }

  private void todayIs(String isoDate) {
    when(clock.instant()).thenReturn(Instant.parse(isoDate + "T12:00:00Z"));
  }

  private DividendYieldDto yieldOf(DividendsDto dividends, String displayName) {
    return dividends.getDividendYield().stream().filter(e -> displayName.equals(e.getDisplayName())).findFirst().orElseThrow();
  }

  private void getDividendsForPortfolio1_noSpecialDividend(MvcResult mvcResult) throws Exception {
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);
    List<Integer> years = dividends.getByYear().stream().map(DividendsByYearDto::getYear).toList();
    assertThat(years).containsExactlyElementsOf(List.of(2020, 2021, 2022, 2023));
    assertThat(dividends.getByYear().get(0).getSumGross().doubleValue()).isCloseTo(0.28, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(0).getSumNet().doubleValue()).isCloseTo(0.21, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumGross().doubleValue()).isCloseTo(2.09, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumNet().doubleValue()).isCloseTo(1.57, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumGross().doubleValue()).isCloseTo(0.78, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumNet().doubleValue()).isCloseTo(0.59, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumGross().doubleValue()).isCloseTo(23.38, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumNet().doubleValue()).isCloseTo(17.53, ACCURACY_ONE_THOUSANDTH);

    for (int year : years) {
      verifyPlausibility(dividends, year);
    }

    List<DividendYieldDto> dividendYields = dividends.getDividendYield();
    assertThat(dividendYields).extracting(DividendYieldDto::getDisplayName).containsExactly("Nvidia", "LVMH");
    DividendYieldDto dividendYield = dividendYields.get(0);
    assertThat(dividendYield.getSecurityIds()).isEqualTo(List.of(SecurityIds.NVDA));
    assertThat(dividendYield.getSecurityGroupId()).isNull();
    assertThat(dividendYield.getRegularDividendPaymentsPerYear()).isEqualTo(4);
    assertThat(dividendYield.getEstimatedPaymentGross().doubleValue()).isCloseTo(3.12, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividendYield.getEstimatedPaymentNet().doubleValue()).isCloseTo(2.36, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividendYield.getCurrentYieldGross().doubleValue()).isCloseTo(0.0009, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getCurrentYieldNet().doubleValue()).isCloseTo(0.0007, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    // yield on cost are similar, because no historical prices exist for NVDA
    assertThat(dividendYield.getYieldOnCostGross().doubleValue()).isCloseTo(0.0009, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getYieldOnCostNet().doubleValue()).isCloseTo(0.0007, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    // the latest NVDA dividend was paid in 2022
    verifyNoTrailingTwelveMonthsIncome(dividendYield);

    verifyLvmhWithoutSpecialDividend(dividendYields.get(1));
  }

  private void getDividendsForPortfolio1And2_noSpecialDividend(MvcResult mvcResult) throws Exception {
    DividendsDto dividends = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), DividendsDto.class);
    List<Integer> years = dividends.getByYear().stream().map(DividendsByYearDto::getYear).toList();
    assertThat(years).containsExactlyElementsOf(List.of(2020, 2021, 2022, 2023));
    assertThat(dividends.getByYear().get(0).getSumGross().doubleValue()).isCloseTo(0.28, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(0).getSumNet().doubleValue()).isCloseTo(0.21, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumGross().doubleValue()).isCloseTo(15.28, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(1).getSumNet().doubleValue()).isCloseTo(14.73, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumGross().doubleValue()).isCloseTo(63.48, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(2).getSumNet().doubleValue()).isCloseTo(63.26, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumGross().doubleValue()).isCloseTo(98.38, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividends.getByYear().get(3).getSumNet().doubleValue()).isCloseTo(92.53, ACCURACY_ONE_THOUSANDTH);

    for (int year : years) {
      verifyPlausibility(dividends, year);
    }

    List<DividendYieldDto> dividendYields = dividends.getDividendYield();
    assertThat(dividendYields).extracting(DividendYieldDto::getDisplayName).containsExactly("Hensoldt", "Nvidia", "LVMH");
    DividendYieldDto dividendYield = dividendYields.get(0);
    assertThat(dividendYield.getSecurityIds()).isEqualTo(List.of(SecurityIds.HAG));
    assertThat(dividendYield.getSecurityGroupId()).isNull();
    assertThat(dividendYield.getRegularDividendPaymentsPerYear()).isEqualTo(1);
    assertThat(dividendYield.getEstimatedPaymentGross().doubleValue()).isCloseTo(75, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividendYield.getEstimatedPaymentNet().doubleValue()).isCloseTo(75, ACCURACY_ONE_THOUSANDTH);
    // 75 / (250 * 12.6), valued at the price derived from the latest buy (transaction 20)
    assertThat(dividendYield.getCurrentYieldGross().doubleValue()).isCloseTo(0.0238, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getCurrentYieldNet().doubleValue()).isCloseTo(0.0238, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    // 75 / 3159 purchase value
    assertThat(dividendYield.getYieldOnCostGross().doubleValue()).isCloseTo(0.0237, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getYieldOnCostNet().doubleValue()).isCloseTo(0.0237, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    // the 2023 dividend (transaction 23), against the same current value and purchase value
    assertThat(dividendYield.getTtmIncomeGross()).isEqualByComparingTo("75");
    assertThat(dividendYield.getTtmIncomeNet()).isEqualByComparingTo("75");
    assertThat(dividendYield.getTtmCurrentYieldGross().doubleValue()).isCloseTo(0.0238, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getTtmCurrentYieldNet().doubleValue()).isCloseTo(0.0238, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getTtmYieldOnCostGross().doubleValue()).isCloseTo(0.0237, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getTtmYieldOnCostNet().doubleValue()).isCloseTo(0.0237, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);

    dividendYield = dividendYields.get(1);
    assertThat(dividendYield.getSecurityIds()).isEqualTo(List.of(SecurityIds.NVDA));
    assertThat(dividendYield.getSecurityGroupId()).isNull();
    assertThat(dividendYield.getRegularDividendPaymentsPerYear()).isEqualTo(4);
    assertThat(dividendYield.getEstimatedPaymentGross().doubleValue()).isCloseTo(3.92, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividendYield.getEstimatedPaymentNet().doubleValue()).isCloseTo(3.04, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividendYield.getCurrentYieldGross().doubleValue()).isCloseTo(0.0009, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getCurrentYieldNet().doubleValue()).isCloseTo(0.0007, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    // yield on cost are similar, because no historical prices exist for NVDA
    assertThat(dividendYield.getYieldOnCostGross().doubleValue()).isCloseTo(0.0009, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getYieldOnCostNet().doubleValue()).isCloseTo(0.0007, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    verifyNoTrailingTwelveMonthsIncome(dividendYield);

    verifyLvmhWithoutSpecialDividend(dividendYields.get(2));
  }

  /**
   * LVMH has a single regular dividend (transaction 26), in 2023. Its current value is 4.25 shares at the price derived from the latest
   * buy (transaction 25), its purchase value 1303.73 + 1791.38.
   */
  private void verifyLvmhWithoutSpecialDividend(DividendYieldDto dividendYield) {
    assertThat(dividendYield.getSecurityIds()).isEqualTo(List.of(SecurityIds.LVMH));
    assertThat(dividendYield.getSecurityGroupId()).isNull();
    verifyNoEstimates(dividendYield);
    assertThat(dividendYield.getTtmIncomeGross()).isEqualByComparingTo("23.38");
    assertThat(dividendYield.getTtmIncomeNet()).isEqualByComparingTo("17.53");
    // 23.38 / (4.25 * 1791.38 / 2.55)
    assertThat(dividendYield.getTtmCurrentYieldGross().doubleValue()).isCloseTo(0.007831, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(dividendYield.getTtmCurrentYieldNet().doubleValue()).isCloseTo(0.005871, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    // 23.38 / 3095.11
    assertThat(dividendYield.getTtmYieldOnCostGross().doubleValue()).isCloseTo(0.007554, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(dividendYield.getTtmYieldOnCostNet().doubleValue()).isCloseTo(0.005664, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
  }

  private void verifyTrailingTwelveMonths(DividendYieldDto dividendYield, double incomeGross, double incomeNet, double currentYieldGross,
                                          double currentYieldNet, double yieldOnCostGross, double yieldOnCostNet) {
    assertThat(dividendYield.getTtmIncomeGross().doubleValue()).isCloseTo(incomeGross, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividendYield.getTtmIncomeNet().doubleValue()).isCloseTo(incomeNet, ACCURACY_ONE_THOUSANDTH);
    assertThat(dividendYield.getTtmCurrentYieldGross().doubleValue()).isCloseTo(currentYieldGross, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getTtmCurrentYieldNet().doubleValue()).isCloseTo(currentYieldNet, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getTtmYieldOnCostGross().doubleValue()).isCloseTo(yieldOnCostGross, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
    assertThat(dividendYield.getTtmYieldOnCostNet().doubleValue()).isCloseTo(yieldOnCostNet, PERCENTAGE_ACCURACY_ONE_HUNDREDTH);
  }

  private void verifyNoEstimates(DividendYieldDto dividendYield) {
    assertThat(dividendYield.getRegularDividendPaymentsPerYear()).isNull();
    assertThat(dividendYield.getEstimatedPaymentGross()).isNull();
    assertThat(dividendYield.getEstimatedPaymentNet()).isNull();
    assertThat(dividendYield.getCurrentYieldGross()).isNull();
    assertThat(dividendYield.getCurrentYieldNet()).isNull();
    assertThat(dividendYield.getYieldOnCostGross()).isNull();
    assertThat(dividendYield.getYieldOnCostNet()).isNull();
  }

  private void verifyNoTrailingTwelveMonthsIncome(DividendYieldDto dividendYield) {
    assertThat(dividendYield.getTtmIncomeGross()).isEqualByComparingTo("0");
    assertThat(dividendYield.getTtmIncomeNet()).isEqualByComparingTo("0");
    assertThat(dividendYield.getTtmCurrentYieldGross()).isEqualByComparingTo("0");
    assertThat(dividendYield.getTtmCurrentYieldNet()).isEqualByComparingTo("0");
    assertThat(dividendYield.getTtmYieldOnCostGross()).isEqualByComparingTo("0");
    assertThat(dividendYield.getTtmYieldOnCostNet()).isEqualByComparingTo("0");
  }


  private void verifyPlausibility(DividendsDto dividends, int year) {
    DividendsByYearDto byYear = dividends.getByYear().stream().filter(e -> e.getYear() == year).toList().get(0);
    assertThat(byYear.getSumGross()).isGreaterThanOrEqualTo(byYear.getSumNet());
    verifyDividends(byYear.getDividends(), byYear.getSumGross().doubleValue(), byYear.getSumNet().doubleValue());

    List<DividendsByQuarterDto> quarters = dividends.getByQuarter().stream().filter(e -> e.getYear() == year).toList();
    List<DividendsByMonthDto> months = dividends.getByMonth().stream().filter(e -> e.getYear() == year).toList();
    assertThat(quarters.size()).isEqualTo(4);
    assertThat(months.size()).isEqualTo(12);

    double allQuartersGrossSum = 0;
    double allQuartersNetSum = 0;
    double monthsGrossSum = 0;
    double monthsNetsSum = 0;
    DividendsByQuarterDto quarter;
    DividendsByMonthDto month;
    for (int i = 0; i < 4; i++) {
      quarter = quarters.get(i);
      assertThat(quarter.getQuarter()).isEqualTo(i + 1);
      verifyDividends(quarter.getDividends(), quarter.getSumGross().doubleValue(), quarter.getSumNet().doubleValue());
      allQuartersGrossSum += quarter.getSumGross().doubleValue();
      allQuartersNetSum += quarter.getSumNet().doubleValue();

      for (int k = 3 * i; k < (3 * i) + 3; k++) {
        month = months.get(k);
        assertThat(month.getMonth()).isEqualTo(k + 1);
        verifyDividends(month.getDividends(), month.getSumGross().doubleValue(), month.getSumNet().doubleValue());
        monthsGrossSum += month.getSumGross().doubleValue();
        monthsNetsSum += month.getSumNet().doubleValue();
      }
      assertThat(monthsGrossSum).isCloseTo(quarter.getSumGross().doubleValue(), ACCURACY_ONE_THOUSANDTH);
      assertThat(monthsNetsSum).isCloseTo(quarter.getSumNet().doubleValue(), ACCURACY_ONE_THOUSANDTH);
      monthsGrossSum = 0;
      monthsNetsSum = 0;
    }
    assertThat(allQuartersGrossSum).isCloseTo(byYear.getSumGross().doubleValue(), ACCURACY_ONE_THOUSANDTH);
    assertThat(allQuartersNetSum).isCloseTo(byYear.getSumNet().doubleValue(), ACCURACY_ONE_THOUSANDTH);
  }

  private void verifyDividends(List<DividendDto> dividends, double expectedSumGross, double expectedSumNet) {
    Set<Long> securityIds = new HashSet<>();
    double sumGross = 0;
    double sumNet = 0;
    double sumGrossPercentage = 0;
    double sumNetPercentage = 0;
    for (DividendDto dividend : dividends) {
      securityIds.addAll(dividend.getSecurityIds());
      sumGross += dividend.getAbsoluteValueGross().doubleValue();
      sumNet += dividend.getAbsoluteValueNet().doubleValue();
      sumGrossPercentage += dividend.getRelativeValueGross().doubleValue();
      sumNetPercentage += dividend.getRelativeValueNet().doubleValue();
    }
    assertThat(securityIds).hasSameSizeAs(dividends);
    assertThat(sumGross).isCloseTo(expectedSumGross, ACCURACY_ONE_THOUSANDTH);
    assertThat(sumNet).isCloseTo(expectedSumNet, ACCURACY_ONE_THOUSANDTH);

    double expectedPercentage = dividends.isEmpty() ? 0.0 : 1.0;
    assertThat(sumGrossPercentage).isCloseTo(expectedPercentage, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
    assertThat(sumNetPercentage).isCloseTo(expectedPercentage, PERCENTAGE_ACCURACY_ONE_THOUSANDTH);
  }

  private ResultActions getDividends(String portfolioIds, Boolean includeSpecialDividends) throws Exception {
    String url = String.format("%s?portfolioIds=%s", ENDPOINT, portfolioIds);
    if (includeSpecialDividends != null) {
      url = String.format("%s&includeSpecialDividends=%b", url, includeSpecialDividends);
    }
    return mockMvc.perform(get(url));
  }
}
