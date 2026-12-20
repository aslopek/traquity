package de.as.traquity.common.arithmetic;

import static integration.Arithmetic.MATH_CONTEXT;
import static java.time.Month.JANUARY;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.assertj.core.data.Offset;
import org.junit.jupiter.api.Test;

class TtwrorFunctionTest {

  private static final Offset<BigDecimal> ACCURACY = Offset.strictOffset(new BigDecimal("0.000000000001"));
  private static final LocalDate START_DATE = LocalDate.of(2020, JANUARY, 1);
  private static final LocalDate FOUR_YEARS_LATER = LocalDate.of(2024, JANUARY, 1); // 1461 days, 4 * 365.25

  @Test
  void value_periodsWithOwnReturn_chainsTheirGrowthFactors() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(
        period("0", "100", "110", "0", true),
        period("110", "50", "120", "60", true)), MATH_CONTEXT);

    assertThat(ttwrorFunction.value()).isEqualByComparingTo("0.2375"); // 110 / 100 * (120 + 60) / (110 + 50) - 1
  }

  @Test
  void value_noPeriods_zero() {
    assertThat(new TtwrorFunction(List.of(), MATH_CONTEXT).value()).isEqualByComparingTo("0");
  }

  @Test
  void value_periodWithoutOwnReturn_netFlowPaidOutAtEndOfLastPeriodWithOwnReturn() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(
        period("0", "100", "0", "120", true),
        period("0", "30", "0", "20", false)), MATH_CONTEXT);

    assertThat(ttwrorFunction.value()).isEqualByComparingTo("0.1"); // (120 + 20 - 30) / 100 - 1
  }

  @Test
  void value_periodWithoutOwnReturnBeforeAnyWithOwnReturn_leftOut() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(
        period("0", "0", "0", "30", false),
        period("0", "100", "110", "0", true)), MATH_CONTEXT);

    assertThat(ttwrorFunction.value()).isEqualByComparingTo("0.1"); // 110 / 100 - 1
  }

  @Test
  void value_periodFromZeroToZero_growsByOne() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(
        period("0", "0", "0", "0", true),
        period("0", "100", "110", "0", true)), MATH_CONTEXT);

    assertThat(ttwrorFunction.value()).isEqualByComparingTo("0.1"); // 110 / 100 - 1
  }

  @Test
  void value_periodFromZeroToNonZero_null() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(
        period("0", "100", "110", "0", true),
        period("0", "0", "50", "0", true)), MATH_CONTEXT);

    assertThat(ttwrorFunction.value()).isNull();
  }

  @Test
  void value_netFlowBeyondValue_belowMinusOne() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(
        period("0", "100", "0", "120", true),
        period("0", "500", "0", "0", false)), MATH_CONTEXT);

    assertThat(ttwrorFunction.value()).isEqualByComparingTo("-4.8"); // (120 - 500) / 100 - 1
  }

  @Test
  void annualizedValue_spreadsReturnOverYears() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(period("0", "100", "207.36", "0", true)), MATH_CONTEXT);

    assertThat(ttwrorFunction.annualizedValue(START_DATE, FOUR_YEARS_LATER)).isCloseTo(new BigDecimal("0.2"), ACCURACY); // 2.0736 = 1.2^4
  }

  @Test
  void annualizedValue_endDateIsStartDate_null() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(period("0", "100", "110", "0", true)), MATH_CONTEXT);

    assertThat(ttwrorFunction.annualizedValue(START_DATE, START_DATE)).isNull();
  }

  @Test
  void annualizedValue_endDateBeforeStartDate_null() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(period("0", "100", "110", "0", true)), MATH_CONTEXT);

    assertThat(ttwrorFunction.annualizedValue(FOUR_YEARS_LATER, START_DATE)).isNull();
  }

  @Test
  void annualizedValue_returnBelowMinusOne_null() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(
        period("0", "100", "0", "120", true),
        period("0", "500", "0", "0", false)), MATH_CONTEXT);

    assertThat(ttwrorFunction.annualizedValue(START_DATE, FOUR_YEARS_LATER)).isNull();
  }

  @Test
  void annualizedValue_returnMinusOne_minusOne() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(period("0", "100", "0", "0", true)), MATH_CONTEXT);

    assertThat(ttwrorFunction.annualizedValue(START_DATE, FOUR_YEARS_LATER)).isEqualByComparingTo("-1");
  }

  @Test
  void annualizedValue_undefinedReturn_null() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(period("0", "0", "50", "0", true)), MATH_CONTEXT);

    assertThat(ttwrorFunction.annualizedValue(START_DATE, FOUR_YEARS_LATER)).isNull();
  }

  @Test
  void annualizedValue_beyondDoubleRange_null() {
    TtwrorFunction ttwrorFunction = new TtwrorFunction(List.of(period("0", "1", "10000000000", "0", true)), MATH_CONTEXT);

    assertThat(ttwrorFunction.annualizedValue(START_DATE, START_DATE.plusDays(1))).isNull(); // (10^10)^365.25
  }

  private TtwrorFunction.Period period(String startValue, String moneyIn, String endValue, String moneyOut, boolean hasOwnReturn) {
    TtwrorFunction.Period period = mock(TtwrorFunction.Period.class);
    when(period.startValue()).thenReturn(new BigDecimal(startValue));
    when(period.moneyIn()).thenReturn(new BigDecimal(moneyIn));
    when(period.endValue()).thenReturn(new BigDecimal(endValue));
    when(period.moneyOut()).thenReturn(new BigDecimal(moneyOut));
    when(period.hasOwnReturn()).thenReturn(hasOwnReturn);
    return period;
  }
}
