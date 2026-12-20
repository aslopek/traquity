package de.as.traquity.common.arithmetic;

import static de.as.traquity.common.arithmetic.MathFunctions.cagr;
import static java.math.BigDecimal.ONE;

import de.as.traquity.common.config.TimeConfig;
import java.math.BigDecimal;
import java.math.MathContext;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;

/**
 * Calculates the true time-weighted rate of return (TTWROR) of consecutive periods. Each period grows by the factor
 * {@code (end value + money paid out) / (start value + money put in)}, and the factors of all periods are chained.
 */
@RequiredArgsConstructor
public class TtwrorFunction {

  private final List<Period> periods;
  private final MathContext mathContext;

  /**
   * Chains the growth factors of all periods, oldest first.
   *
   * <p>A period without a return of its own grows by {@code 1}. Its money paid out less its money put in counts as paid out at the end of
   * the last earlier period that has a return of its own, and is left out where there is none. A period whose start value plus money put
   * in and whose end value plus money paid out are both {@code 0} grows by {@code 1} as well.
   *
   * @return the return as a ratio, {@code 0.1} meaning 10 %, {@code 0} without any period, or {@code null} if a period's end value plus
   *     money paid out is not {@code 0} while its start value plus money put in is
   */
  public BigDecimal value() {
    List<BigDecimal> numerators = new ArrayList<>(periods.size());
    List<BigDecimal> denominators = new ArrayList<>(periods.size());

    for (Period period : periods) {
      if (period.hasOwnReturn()) {
        numerators.add(period.endValue().add(period.moneyOut(), mathContext));
        denominators.add(period.startValue().add(period.moneyIn(), mathContext));
      } else if (!numerators.isEmpty()) {
        BigDecimal netFlow = period.moneyOut().subtract(period.moneyIn(), mathContext);
        numerators.set(numerators.size() - 1, numerators.getLast().add(netFlow, mathContext));
      }
    }

    BigDecimal growthFactor = ONE;
    for (int i = 0; i < numerators.size(); i++) {
      BigDecimal numerator = numerators.get(i);
      BigDecimal denominator = denominators.get(i);
      if (denominator.signum() == 0) {
        if (numerator.signum() != 0) {
          return null;
        }
        continue;
      }

      growthFactor = growthFactor.multiply(numerator.divide(denominator, mathContext), mathContext);
    }

    return growthFactor.subtract(ONE, mathContext);
  }

  /**
   * Spreads the return of {@link #value()} over the years from {@code startDate} to {@code endDate}, a year counting
   * {@link TimeConfig#DAYS_PER_YEAR} days.
   *
   * @param startDate the date the first period starts on
   * @param endDate   the date the last period ends on
   * @return the yearly rate as a ratio, {@code (1 + value())^(DAYS_PER_YEAR / days) - 1}, or {@code null} if {@code value()} is
   *     {@code null} or below {@code -1}, {@code endDate} is not after {@code startDate}, or the rate is too large to represent
   */
  public BigDecimal annualizedValue(LocalDate startDate, LocalDate endDate) {
    BigDecimal value = value();
    if (value == null || !endDate.isAfter(startDate)) {
      return null;
    }
    BigDecimal growthFactor = ONE.add(value, mathContext);
    if (growthFactor.signum() < 0) {
      return null;
    }

    try {
      return cagr(growthFactor, startDate, endDate, mathContext);
    } catch (NumberFormatException e) {
      // the power exceeds the range of a double
      return null;
    }
  }

  /**
   * A stretch of time whose value and flows enter a TTWROR.
   *
   * @param startValue   the value held at the start of the period, before money is put in
   * @param moneyIn      the money put in at the start of the period
   * @param endValue     the value held at the end of the period, after money is paid out
   * @param moneyOut     the money paid out at the end of the period, negative for money put in at its end
   * @param hasOwnReturn whether anything was held during the period, so its value can have grown
   */
  public record Period(BigDecimal startValue, BigDecimal moneyIn, BigDecimal endValue, BigDecimal moneyOut, boolean hasOwnReturn) {}
}
