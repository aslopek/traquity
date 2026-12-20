package de.as.traquity.price.security.historical;

import static integration.Accuracy.ACCURACY_ONE_MILLIONTH;
import static integration.Accuracy.closeTo;
import static integration.SecurityIds.AMZN;
import static integration.SecurityIds.CRM;
import static integration.SecurityIds.PINS;
import static java.time.DayOfWeek.SATURDAY;
import static java.time.DayOfWeek.SUNDAY;
import static java.time.Month.DECEMBER;
import static java.time.Month.JANUARY;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.context.jdbc.SqlMergeMode.MergeMode.MERGE;

import integration.IntegrationTest;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.NavigableMap;
import java.util.TreeMap;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlMergeMode;

@IntegrationTest
class HistoricalSecurityPriceServiceTest {

  private static final ZoneId ZONE = ZoneId.of("Europe/Berlin");
  private static final Comparator<BigDecimal> CLOSE_TO = closeTo(ACCURACY_ONE_MILLIONTH);

  @Autowired
  private HistoricalSecurityPriceService historicalSecurityPriceService;

  @MockitoBean
  private Clock clock;

  @BeforeEach
  void setUp() {
    today(december(29));
  }

  @Test
  void getDailyPrices_storedPricesOnTheirDays_weekdayGapsFilled_weekendLeftOut() {
    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(AMZN, december(21), "EUR");

    assertDailyPrices(result, "EUR", new ExpectedPrices()
        .on(december(21), "139.2")
        .on(december(22), "139.26")
        .on(december(25), "139.26") // no stored price, the one of 2023-12-22 is in effect
        .on(december(26), "139.26") // no stored price, the one of 2023-12-22 is in effect
        .on(december(27), "138.22")
        .on(december(28), "138.34")
        .on(december(29), "138.58"));
  }

  @Test
  void getDailyPrices_firstDayWithoutStoredPrice_takesLatestPriceStoredBeforeIt() {
    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(AMZN, december(25), "EUR");

    assertDailyPrices(result, "EUR", new ExpectedPrices()
        .on(december(25), "139.26") // no stored price, the one of 2023-12-22 is in effect
        .on(december(26), "139.26")  // no stored price, the one of 2023-12-22 is in effect
        .on(december(27), "138.22")
        .on(december(28), "138.34")
        .on(december(29), "138.58"));
  }

  @Test
  void getDailyPrices_firstDayOnSaturday_covered() {
    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(AMZN, december(23), "EUR");

    assertDailyPrices(result, "EUR", new ExpectedPrices()
        .on(december(23), "139.26") // the price of 2023-12-22; Sunday 2023-12-24 is not covered
        .on(december(25), "139.26") // no stored price, the one of 2023-12-22 is in effect
        .on(december(26), "139.26") // no stored price, the one of 2023-12-22 is in effect
        .on(december(27), "138.22")
        .on(december(28), "138.34")
        .on(december(29), "138.58"));
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      INSERT INTO HISTORICAL_SECURITY_PRICE (SECURITY_ID, DATA_SOURCE_ID, PRICE, CURRENCY, DATE, CREATED_AT, UPDATED_AT)
      VALUES ((SELECT ID FROM SECURITY WHERE NAME = 'Amazon'), NULL, 140.0, 'EUR', '2023-12-23', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
      """)
  void getDailyPrices_priceStoredOnSaturday_keptAndInEffectOnFollowingWeekdays() {
    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(AMZN, december(21), "EUR");

    assertDailyPrices(result, "EUR", new ExpectedPrices()
        .on(december(21), "139.2")
        .on(december(22), "139.26")
        .on(december(23), "140.0") // inserted for this test
        .on(december(25), "140.0") // no stored price, the one of 2023-12-23 is in effect
        .on(december(26), "140.0") // no stored price, the one of 2023-12-23 is in effect
        .on(december(27), "138.22")
        .on(december(28), "138.34")
        .on(december(29), "138.58"));
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      DELETE FROM HISTORICAL_SECURITY_PRICE WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Amazon') AND DATE < '2023-12-27';
      """)
  void getDailyPrices_noPriceStoredOnOrBeforeADay_dayLeftOut() {
    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(AMZN, december(22), "EUR");

    assertDailyPrices(result, "EUR", new ExpectedPrices()
        .on(december(27), "138.22")
        .on(december(28), "138.34")
        .on(december(29), "138.58"));
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      DELETE FROM HISTORICAL_SECURITY_PRICE WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Amazon') AND DATE < '2023-12-27';
      """)
  void getDailyPrices_noFirstDay_startsOnOldestStoredPrice() {
    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(AMZN, null, "EUR");

    assertDailyPrices(result, "EUR", new ExpectedPrices()
        .on(december(27), "138.22")
        .on(december(28), "138.34")
        .on(december(29), "138.58"));
  }

  @Test
  void getDailyPrices_todayAfterLatestStoredPrice_filledThroughTodayOnly() {
    today(LocalDate.of(2024, JANUARY, 3));

    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(AMZN, december(27), "EUR");

    assertDailyPrices(result, "EUR", new ExpectedPrices()
        .on(december(27), "138.22")
        .on(december(28), "138.34")
        .on(december(29), "138.58")
        .onWeekdays(
            LocalDate.of(2024, JANUARY, 1),
            LocalDate.of(2024, JANUARY, 3),
            "138.58"));
  }

  @Test
  void getDailyPrices_todayBeforeLatestStoredPrice_laterStoredPricesKeptUnfilled() {
    today(december(21));

    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(AMZN, december(20), "EUR");

    assertDailyPrices(result, "EUR", new ExpectedPrices()
        .on(december(20), "140.94")
        .on(december(21), "139.2")
        // prices after this line are stored, but 'in the future' from this test's perspective, which is why missing weekdays aren't filled
        .on(december(22), "139.26")
        .on(december(27), "138.22")
        .on(december(28), "138.34")
        .on(december(29), "138.58"));
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      DELETE FROM HISTORICAL_SECURITY_PRICE WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Pinterest') AND DATE > '2023-12-04';
      """)
  void getDailyPrices_dayWithoutStoredPrice_convertedAtTheRateOfThatDay() {
    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(PINS, december(4), "EUR");

    // the 34.50 USD of 2023-12-04 are in effect on every day
    assertDailyPrices(result, "EUR", new ExpectedPrices()
        .on(december(4), "31.7445712183")    // / 1.0868 EUR/USD of 2023-12-04
        .on(december(5), "31.8942405473")    // / 1.0817 EUR/USD of 2023-12-05
        .on(december(6), "32.0096492856")    // / 1.0778 EUR/USD of 2023-12-06
        .on(december(7), "32.0304521400")    // / 1.0771 EUR/USD of 2023-12-07
        .onWeekdays(december(8), december(29), "32.0126194674")); // / 1.0777 EUR/USD of 2023-12-08, the latest rate
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      UPDATE HISTORICAL_SECURITY_PRICE SET CURRENCY = 'CHF'
      WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Pinterest') AND DATE = '2023-12-28';
      """)
  void getDailyPrices_dayWithUnconvertiblePrice_leftOut() {
    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(PINS, december(27), "EUR");

    assertDailyPrices(result, "EUR", new ExpectedPrices()
        .on(december(27), "34.6107451053")   // 37.30 USD / 1.0777 EUR/USD
        // 2023-12-28 is left out: its price is stored in CHF, and no rate converts CHF into EUR
        .on(december(29), "34.3694905818")); // 37.04 USD / 1.0777 EUR/USD
  }

  @Test
  @SqlMergeMode(MERGE)
  @Sql(statements = """
      UPDATE HISTORICAL_SECURITY_PRICE SET CURRENCY = 'EUR'
      WHERE SECURITY_ID = (SELECT ID FROM SECURITY WHERE NAME = 'Pinterest') AND DATE = '2023-12-29';
      """)
  void getDailyPrices_noCurrency_inCurrencyOfLatestStoredPrice() {
    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(PINS, december(27));

    assertDailyPrices(result, "EUR", new ExpectedPrices()
        .on(december(27), "34.6107451053")   // 37.30 USD / 1.0777 EUR/USD
        .on(december(28), "34.5829080449")   // 37.27 USD / 1.0777 EUR/USD
        .on(december(29), "37.04"));
  }

  @Test
  void getDailyPrices_noCurrency_noStoredPrice_emptyWithoutCurrency() {
    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(CRM, december(27));

    assertDailyPrices(result, null, new ExpectedPrices());
  }

  @Test
  void getDailyPrices_noStoredPrice_emptyInRequestedCurrency() {
    DailySecurityPrices result = historicalSecurityPriceService.getDailyPrices(CRM, december(27), "EUR");

    assertDailyPrices(result, "EUR", new ExpectedPrices());
  }

  private void today(LocalDate today) {
    when(clock.instant()).thenReturn(today.atStartOfDay(ZONE).toInstant());
    when(clock.getZone()).thenReturn(ZONE);
  }

  private static void assertDailyPrices(DailySecurityPrices actual, String currency, ExpectedPrices expected) {
    assertThat(actual).usingRecursiveComparison()
        .withComparatorForType(CLOSE_TO, BigDecimal.class)
        .isEqualTo(new DailySecurityPrices(currency, expected.prices));
  }

  private static LocalDate december(int day) {
    return LocalDate.of(2023, DECEMBER, day);
  }

  private static final class ExpectedPrices {

    private final NavigableMap<LocalDate, BigDecimal> prices = new TreeMap<>();

    ExpectedPrices on(LocalDate day, String price) {
      prices.put(day, new BigDecimal(price));
      return this;
    }

    ExpectedPrices onWeekdays(LocalDate from, LocalDate to, String price) {
      for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
        if (day.getDayOfWeek() != SATURDAY && day.getDayOfWeek() != SUNDAY) {
          prices.put(day, new BigDecimal(price));
        }
      }
      return this;
    }
  }
}
