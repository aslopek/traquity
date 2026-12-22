package de.as.traquity.portfolio.dividend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import de.as.traquity.portfolio.dividend.api.model.DividendYieldDto;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class DividendYieldComparatorTest {

  private final DividendYieldComparator subject = new DividendYieldComparator();

  @Test
  void sort_withAndWithoutPaymentRhythm_withRhythmFirst() {
    DividendYieldDto withLowYield = withPaymentRhythm("1", "9");
    DividendYieldDto withoutHighYield = withoutPaymentRhythm("9", "9");

    assertSortedForEveryPermutation(withLowYield, withoutHighYield);
  }

  @Test
  void sort_withPaymentRhythm_absentThenYieldOnCostDescending() {
    DividendYieldDto absent = withPaymentRhythm(null, "5");
    DividendYieldDto high = withPaymentRhythm("8", "1");
    DividendYieldDto middle = withPaymentRhythm("4", "2");
    DividendYieldDto low = withPaymentRhythm("3", "9");

    assertSortedForEveryPermutation(absent, high, middle, low);
  }

  @Test
  void sort_withoutPaymentRhythm_absentThenTtmYieldOnCostDescending() {
    DividendYieldDto absent = withoutPaymentRhythm(null, "5");
    DividendYieldDto high = withoutPaymentRhythm("8", "1");
    DividendYieldDto middle = withoutPaymentRhythm("4", "2");
    DividendYieldDto low = withoutPaymentRhythm("3", "9");

    assertSortedForEveryPermutation(absent, high, middle, low);
  }

  private DividendYieldDto withPaymentRhythm(String yieldOnCostGross, String ttmYieldOnCostGross) {
    DividendYieldDto dividendYield = dividendYield(yieldOnCostGross, ttmYieldOnCostGross);
    when(dividendYield.getRegularDividendPaymentsPerYear()).thenReturn(4);
    return dividendYield;
  }

  private DividendYieldDto withoutPaymentRhythm(String ttmYieldOnCostGross, String yieldOnCostGross) {
    DividendYieldDto dividendYield = dividendYield(yieldOnCostGross, ttmYieldOnCostGross);
    when(dividendYield.getRegularDividendPaymentsPerYear()).thenReturn(null);
    return dividendYield;
  }

  private DividendYieldDto dividendYield(String yieldOnCostGross, String ttmYieldOnCostGross) {
    DividendYieldDto dividendYield = mock(DividendYieldDto.class);
    when(dividendYield.getYieldOnCostGross()).thenReturn(yieldOnCostGross == null ? null : new BigDecimal(yieldOnCostGross));
    when(dividendYield.getTtmYieldOnCostGross()).thenReturn(ttmYieldOnCostGross == null ? null : new BigDecimal(ttmYieldOnCostGross));
    return dividendYield;
  }

  private void assertSortedForEveryPermutation(DividendYieldDto... expectedOrder) {
    List<DividendYieldDto> expected = List.of(expectedOrder);
    for (List<DividendYieldDto> permutation : permutationsOf(expected)) {
      List<DividendYieldDto> sorted = new ArrayList<>(permutation);
      sorted.sort(subject);

      assertThat(sorted).as("initial order %s", permutation).containsExactlyElementsOf(expected);
    }
  }

  private List<List<DividendYieldDto>> permutationsOf(List<DividendYieldDto> dividendYields) {
    if (dividendYields.size() <= 1) {
      return List.of(dividendYields);
    }
    List<List<DividendYieldDto>> permutations = new ArrayList<>();
    for (DividendYieldDto first : dividendYields) {
      List<DividendYieldDto> rest = new ArrayList<>(dividendYields);
      rest.remove(first);
      for (List<DividendYieldDto> permutation : permutationsOf(rest)) {
        List<DividendYieldDto> result = new ArrayList<>(List.of(first));
        result.addAll(permutation);
        permutations.add(result);
      }
    }
    return permutations;
  }
}
