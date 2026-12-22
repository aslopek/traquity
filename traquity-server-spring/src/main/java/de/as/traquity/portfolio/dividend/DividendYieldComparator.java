package de.as.traquity.portfolio.dividend;

import de.as.traquity.portfolio.dividend.api.model.DividendYieldDto;
import java.math.BigDecimal;
import java.util.Comparator;

/**
 * Orders dividend yields in two parts. Entries with a payment rhythm come first, ordered by estimated yield on cost. Entries without
 * one follow, ordered by trailing twelve months yield on cost. Within each part, an absent yield comes first and the rest follow
 * descending.
 */
class DividendYieldComparator implements Comparator<DividendYieldDto> {

  private static final Comparator<DividendYieldDto> ORDER = Comparator
      .comparing(DividendYieldComparator::hasNoPaymentRhythm)
      .thenComparing(DividendYieldComparator::yieldOnCostForOrdering, Comparator.nullsFirst(Comparator.reverseOrder()));

  @Override
  public int compare(DividendYieldDto first, DividendYieldDto second) {
    return ORDER.compare(first, second);
  }

  private static boolean hasNoPaymentRhythm(DividendYieldDto dividendYield) {
    return dividendYield.getRegularDividendPaymentsPerYear() == null;
  }

  private static BigDecimal yieldOnCostForOrdering(DividendYieldDto dividendYield) {
    if (hasNoPaymentRhythm(dividendYield)) {
      return dividendYield.getTtmYieldOnCostGross();
    }
    return dividendYield.getYieldOnCostGross();
  }
}
