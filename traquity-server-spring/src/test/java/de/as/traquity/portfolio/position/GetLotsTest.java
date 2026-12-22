package de.as.traquity.portfolio.position;

import static integration.Accuracy.ACCURACY_ONE_THOUSANDTH;
import static integration.PortfolioIds.PURCHASE_VALUE_ZERO;
import static integration.PortfolioIds.FIRST_PORTFOLIO;
import static integration.SecurityIds.AMZN;
import static integration.SecurityIds.GOOGL;
import static integration.SecurityIds.HAG;
import static integration.SecurityIds.MSFT;
import static java.math.BigDecimal.ZERO;
import static java.time.Month.APRIL;
import static java.time.Month.DECEMBER;
import static java.time.Month.JANUARY;
import static java.time.Month.MARCH;
import static java.time.Month.NOVEMBER;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.context.jdbc.SqlMergeMode.MergeMode.MERGE;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import de.as.traquity.portfolio.position.api.model.LotDto;
import integration.IntegrationTest;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlMergeMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class GetLotsTest {

  private static final String ENDPOINT = "/portfolios/%d/securities/%d/lots";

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
  void getLots_latestPriceAvailable_ok() throws Exception {

    MvcResult mvcResult = getLots(FIRST_PORTFOLIO, AMZN).andExpect(status().isOk()).andReturn();
    List<LotDto> lots = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {
    });

    assertThat(lots).hasSize(2);

    LotDto lot = lots.getFirst();
    assertThat(lot.getPortfolioId()).isEqualTo(FIRST_PORTFOLIO);
    assertThat(lot.getSecurityId()).isEqualTo(AMZN);
    assertThat(lot.getCurrency()).isEqualTo("EUR");
    assertThat(lot.getDate()).isEqualTo(LocalDate.of(2020, NOVEMBER, 10));
    assertThat(lot.getTime()).isEqualTo("19:59:12");
    assertThat(lot.getHoldingPeriodInDays()).isEqualTo(1147);
    assertThat(lot.getCount()).isEqualByComparingTo("27");
    assertThat(lot.getPurchaseValueAbsolute()).isEqualByComparingTo("3483.68");
    assertThat(lot.getTax()).isEqualByComparingTo(ZERO);
    assertThat(lot.getFee()).isEqualTo("10");
    // current price 138.58 EUR
    assertThat(lot.getMarketValueAbsolute()).isEqualByComparingTo("3741.66");
    assertThat(lot.getPerformanceAbsolute()).isEqualByComparingTo("257.98");
    assertThat(lot.getPerformanceRelative()).isCloseTo(new BigDecimal("0.07406"), ACCURACY_ONE_THOUSANDTH);
    assertThat(lot.getCagr()).isCloseTo(new BigDecimal("0.02301"), ACCURACY_ONE_THOUSANDTH);

    lot = lots.get(1);
    assertThat(lot.getPortfolioId()).isEqualTo(FIRST_PORTFOLIO);
    assertThat(lot.getSecurityId()).isEqualTo(AMZN);
    assertThat(lot.getCurrency()).isEqualTo("EUR");
    assertThat(lot.getDate()).isEqualTo(LocalDate.of(2021, APRIL, 26));
    assertThat(lot.getTime()).isEqualTo("16:57:56");
    assertThat(lot.getHoldingPeriodInDays()).isEqualTo(980);
    assertThat(lot.getCount()).isEqualByComparingTo("27");
    assertThat(lot.getPurchaseValueAbsolute()).isEqualByComparingTo("3737.48");
    assertThat(lot.getTax()).isEqualByComparingTo(ZERO);
    assertThat(lot.getFee()).isEqualTo("10");
    // current price 138.58 EUR
    assertThat(lot.getMarketValueAbsolute()).isEqualByComparingTo("3741.66");
    assertThat(lot.getPerformanceAbsolute()).isEqualByComparingTo("4.18");
    assertThat(lot.getPerformanceRelative()).isCloseTo(new BigDecimal("0.00112"), ACCURACY_ONE_THOUSANDTH);
    assertThat(lot.getCagr()).isCloseTo(new BigDecimal("0.00042"), ACCURACY_ONE_THOUSANDTH);
  }

  @Test
  void getLots_purchaseValueZero_performanceRelativeAndCagrInfinite() throws Exception {
    MvcResult mvcResult = getLots(PURCHASE_VALUE_ZERO, GOOGL).andExpect(status().isOk()).andReturn();
    List<LotDto> lots = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {
    });

    assertThat(lots).hasSize(1);
    LotDto lot = lots.getFirst();
    assertThat(lot.getPortfolioId()).isEqualTo(PURCHASE_VALUE_ZERO);
    assertThat(lot.getSecurityId()).isEqualTo(GOOGL);
    assertThat(lot.getDate()).isEqualTo(LocalDate.of(2020, MARCH, 13));
    assertThat(lot.getCount()).isEqualByComparingTo("40");
    assertThat(lot.getPurchaseValueAbsolute()).isEqualByComparingTo(ZERO);
    // current price 126.76 EUR
    assertThat(lot.getMarketValueAbsolute()).isEqualByComparingTo("5070.4");
    assertThat(lot.getPerformanceAbsolute()).isEqualByComparingTo("5070.4");
    assertThat(lot.getPerformanceRelative()).isNull();
    assertThat(lot.getCagr()).isNull();
  }

  @SqlMergeMode(MERGE)
  @Sql(statements = """
      DELETE FROM historical_security_price;
      """)
  @Test
  void getLots_noPriceAvailable_cagrAbsent() throws Exception {
    MvcResult mvcResult = getLots(FIRST_PORTFOLIO, AMZN).andExpect(status().isOk()).andReturn();
    List<LotDto> lots = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {
    });

    assertThat(lots).hasSize(2);

    LotDto lot = lots.getFirst();
    assertThat(lot.getPortfolioId()).isEqualTo(FIRST_PORTFOLIO);
    assertThat(lot.getSecurityId()).isEqualTo(AMZN);
    assertThat(lot.getCurrency()).isEqualTo("EUR");
    assertThat(lot.getDate()).isEqualTo(LocalDate.of(2020, NOVEMBER, 10));
    assertThat(lot.getTime()).isEqualTo("19:59:12");
    assertThat(lot.getHoldingPeriodInDays()).isEqualTo(1147);
    assertThat(lot.getCount()).isEqualByComparingTo("27");
    assertThat(lot.getPurchaseValueAbsolute()).isEqualByComparingTo("3483.68");
    assertThat(lot.getTax()).isEqualByComparingTo(ZERO);
    assertThat(lot.getFee()).isEqualTo("10");
    assertThat(lot.getMarketValueAbsolute()).isEqualByComparingTo("3483.68");
    assertThat(lot.getPerformanceAbsolute()).isZero();
    assertThat(lot.getPerformanceRelative()).isZero();
    assertThat(lot.getCagr()).isNull();

    lot = lots.get(1);
    assertThat(lot.getPortfolioId()).isEqualTo(FIRST_PORTFOLIO);
    assertThat(lot.getSecurityId()).isEqualTo(AMZN);
    assertThat(lot.getCurrency()).isEqualTo("EUR");
    assertThat(lot.getDate()).isEqualTo(LocalDate.of(2021, APRIL, 26));
    assertThat(lot.getTime()).isEqualTo("16:57:56");
    assertThat(lot.getHoldingPeriodInDays()).isEqualTo(980);
    assertThat(lot.getCount()).isEqualByComparingTo("27");
    assertThat(lot.getPurchaseValueAbsolute()).isEqualByComparingTo("3737.48");
    assertThat(lot.getTax()).isEqualByComparingTo(ZERO);
    assertThat(lot.getFee()).isEqualTo("10");
    assertThat(lot.getMarketValueAbsolute()).isEqualByComparingTo("3737.48");
    assertThat(lot.getPerformanceAbsolute()).isZero();
    assertThat(lot.getPerformanceRelative()).isZero();
    assertThat(lot.getCagr()).isNull();
  }

  @SqlMergeMode(MERGE)
  @Sql(statements = """
      UPDATE transaction
      SET date = '2024-01-01'
      WHERE id = 12;
      """)
  @Test
  void getLots_lotDatedToday_cagrAbsent() throws Exception {
    verifyLatestLotWithoutCagr(LocalDate.of(2024, JANUARY, 1));
  }

  @SqlMergeMode(MERGE)
  @Sql(statements = """
      UPDATE transaction
      SET date = '2024-01-02'
      WHERE id = 12;
      """)
  @Test
  void getLots_lotDatedInTheFuture_cagrAbsent() throws Exception {
    verifyLatestLotWithoutCagr(LocalDate.of(2024, JANUARY, 2));
  }

  private void verifyLatestLotWithoutCagr(LocalDate date) throws Exception {
    MvcResult mvcResult = getLots(FIRST_PORTFOLIO, AMZN).andExpect(status().isOk()).andReturn();
    List<LotDto> lots = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {
    });

    assertThat(lots).hasSize(2);
    assertThat(lots.getFirst().getCagr()).isCloseTo(new BigDecimal("0.02301"), ACCURACY_ONE_THOUSANDTH);

    LotDto lot = lots.get(1);
    assertThat(lot.getDate()).isEqualTo(date);
    // current price 138.58 EUR
    assertThat(lot.getMarketValueAbsolute()).isEqualByComparingTo("3741.66");
    assertThat(lot.getPerformanceAbsolute()).isEqualByComparingTo("4.18");
    assertThat(lot.getPerformanceRelative()).isCloseTo(new BigDecimal("0.00112"), ACCURACY_ONE_THOUSANDTH);
    assertThat(lot.getCagr()).isNull();
  }

  @SqlMergeMode(MERGE)
  @Sql(statements = """
      UPDATE historical_security_price
      SET currency = 'USD'
      WHERE security_id = 13 AND date = '2023-12-29';
      """)
  @Test
  void getLots_latestPriceOnlyConvertibleWithOutdatedExchangeRate_convertedWithIt() throws Exception {
    MvcResult mvcResult = getLots(FIRST_PORTFOLIO, AMZN).andExpect(status().isOk()).andReturn();
    List<LotDto> lots = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {
    });

    assertThat(lots).hasSize(2);
    LotDto lot = lots.getFirst();
    assertThat(lot.getDate()).isEqualTo(LocalDate.of(2020, NOVEMBER, 10));
    assertThat(lot.getCurrency()).isEqualTo("EUR");
    // 27 * 138.58 USD / 1.0777 EUR/USD of 2023-12-08, the latest rate and older than 7 days
    assertThat(lot.getMarketValueAbsolute()).isCloseTo(new BigDecimal("3471.89385"), ACCURACY_ONE_THOUSANDTH);
    assertThat(lot.getPerformanceAbsolute()).isCloseTo(new BigDecimal("-11.78615"), ACCURACY_ONE_THOUSANDTH);
  }

  @SqlMergeMode(MERGE)
  @Sql(statements = """
      UPDATE transaction
      SET tax = '50'
      WHERE id = 5;
      
      UPDATE transaction
      SET security_count_split_adjusted = '31.5',
          date = '2020-11-11' -- transaction must be after transaction 5
      WHERE id = 4;
      """)
  @Test
  void getLots_partialLot_ok() throws Exception {
    MvcResult mvcResult = getLots(FIRST_PORTFOLIO, AMZN).andExpect(status().isOk()).andReturn();
    List<LotDto> lots = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {
    });

    assertThat(lots).hasSize(2);

    LotDto lot = lots.getFirst();
    assertThat(lot.getPortfolioId()).isEqualTo(FIRST_PORTFOLIO);
    assertThat(lot.getSecurityId()).isEqualTo(AMZN);
    assertThat(lot.getCurrency()).isEqualTo("EUR");
    assertThat(lot.getDate()).isEqualTo(LocalDate.of(2020, NOVEMBER, 10));
    assertThat(lot.getTime()).isEqualTo("19:59:12");
    assertThat(lot.getHoldingPeriodInDays()).isEqualTo(1147);
    assertThat(lot.getCount()).isEqualByComparingTo("22.5");
    assertThat(lot.getPurchaseValueAbsolute()).isCloseTo(new BigDecimal("2903.0667"), ACCURACY_ONE_THOUSANDTH);
    assertThat(lot.getTax()).isCloseTo(new BigDecimal("41.6667"), ACCURACY_ONE_THOUSANDTH);
    assertThat(lot.getFee()).isCloseTo(new BigDecimal("8.3333"), ACCURACY_ONE_THOUSANDTH);
    // current price 138.58 EUR
    assertThat(lot.getMarketValueAbsolute()).isEqualByComparingTo("3118.05");
    assertThat(lot.getPerformanceAbsolute()).isCloseTo(new BigDecimal("214.9833"), ACCURACY_ONE_THOUSANDTH);
    assertThat(lot.getPerformanceRelative()).isCloseTo(new BigDecimal("0.07406"), ACCURACY_ONE_THOUSANDTH);
    assertThat(lot.getCagr()).isCloseTo(new BigDecimal("0.02301"), ACCURACY_ONE_THOUSANDTH);

    lot = lots.get(1);
    assertThat(lot.getPortfolioId()).isEqualTo(FIRST_PORTFOLIO);
    assertThat(lot.getSecurityId()).isEqualTo(AMZN);
    assertThat(lot.getCurrency()).isEqualTo("EUR");
    assertThat(lot.getDate()).isEqualTo(LocalDate.of(2021, APRIL, 26));
    assertThat(lot.getTime()).isEqualTo("16:57:56");
    assertThat(lot.getHoldingPeriodInDays()).isEqualTo(980);
    assertThat(lot.getCount()).isEqualByComparingTo("27");
    assertThat(lot.getPurchaseValueAbsolute()).isEqualByComparingTo("3737.48");
    assertThat(lot.getTax()).isEqualByComparingTo(ZERO);
    assertThat(lot.getFee()).isEqualTo("10");
    // current price 138.58 EUR
    assertThat(lot.getMarketValueAbsolute()).isEqualByComparingTo("3741.66");
    assertThat(lot.getPerformanceAbsolute()).isEqualByComparingTo("4.18");
    assertThat(lot.getPerformanceRelative()).isCloseTo(new BigDecimal("0.00112"), ACCURACY_ONE_THOUSANDTH);
    assertThat(lot.getCagr()).isCloseTo(new BigDecimal("0.00042"), ACCURACY_ONE_THOUSANDTH);
  }

  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO PORTFOLIO(ID, NAME, CURRENCY, CREATED_AT, UPDATED_AT, VERSION)
      VALUES (100, 'D1', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
             (101, 'D2', 'EUR', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      INSERT INTO TRANSACTION(ID, DATE, TIME, PORTFOLIO_ID, SECURITY_ID, TRANSACTION_TYPE, SECURITY_COUNT_ORIGINAL, SECURITY_COUNT_SPLIT_ADJUSTED, GROSS_VALUE, TAX, FEE, CREATED_AT, UPDATED_AT, VERSION)
      VALUES  (3001, '2023-12-01', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Hensoldt'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (3002, '2023-12-01', null, 100, (SELECT ID FROM SECURITY WHERE NAME = 'Hensoldt'), 'SELL', '4', null, '48', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              --
              (3003, '2023-12-01', null, 101, (SELECT ID FROM SECURITY WHERE NAME = 'Hensoldt'), 'SELL', '4', null, '48', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0),
              (3004, '2023-12-01', null, 101, (SELECT ID FROM SECURITY WHERE NAME = 'Hensoldt'), 'BUY', '10', null, '100', null, null, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 0);
      """)
  @ParameterizedTest
  @ValueSource(longs = {100, 101})
  void getLots_sameDayBuyAndSellWithoutTime_sellReducesLotRegardlessOfIds(long portfolioId) throws Exception {
    MvcResult mvcResult = getLots(portfolioId, HAG).andExpect(status().isOk()).andReturn();
    List<LotDto> lots = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {
    });

    assertThat(lots).hasSize(1);
    assertThat(lots.getFirst().getDate()).isEqualTo(LocalDate.of(2023, DECEMBER, 1));
    assertThat(lots.getFirst().getCount()).isEqualByComparingTo("6");
    assertThat(lots.getFirst().getPurchaseValueAbsolute()).isEqualByComparingTo("60");
  }

  @Test
  void getLots_securityNotPartOfPortfolio_ok() throws Exception {
    MvcResult mvcResult = getLots(FIRST_PORTFOLIO, MSFT).andExpect(status().isOk()).andReturn();
    List<LotDto> lots = objectMapper.readValue(mvcResult.getResponse().getContentAsString(), new TypeReference<>() {
    });
    assertThat(lots).isEmpty();
  }

  @Test
  void getLots_securityIdDoesNotExist_notFound() throws Exception {
    MvcResult mvcResult = getLots(FIRST_PORTFOLIO, 999).andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  @Test
  void getLots_portfolioIdDoesNotExist_notFound() throws Exception {
    MvcResult mvcResult = getLots(999, AMZN).andExpect(status().isNotFound()).andReturn();
    assertThat(mvcResult.getResponse().getContentLength()).isZero();
  }

  private ResultActions getLots(long portfolioId, long securityId) throws Exception {
    return mockMvc.perform(get(String.format(ENDPOINT, portfolioId, securityId)));
  }
}
