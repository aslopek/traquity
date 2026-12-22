import {RebasedPortfolioValue} from './rebased-portfolio-value.type';
import {relativeTo} from './portfolio-values';
import {RelativePerformance} from '../../../../common/types/relative-performance';

export type DateRangeGrowth = {
  growthAbsolute: number
  growthRelative: RelativePerformance
};

/**
 * Measures how much the portfolio grew over the shown days, were it worth `lastValue` on the last shown day. Rebased portfolio values grow
 * from the first shown day's value, all others from the last shown day's invested capital. A single shown day has no growth.
 *
 * @param portfolioValues the shown days, ascending by date; at least one
 * @param isRebased whether `portfolioValues` is rebased against the first shown day's value
 * @param lastValue the portfolio's value on the last shown day
 * @returns the growth in the portfolio currency and relative to the value it grows from
 */
export function dateRangeGrowth(portfolioValues: RebasedPortfolioValue[], isRebased: boolean, lastValue: number): DateRangeGrowth {
  if (portfolioValues.length === 1) {
    return {growthAbsolute: 0, growthRelative: 0};
  }
  const last: RebasedPortfolioValue = portfolioValues[portfolioValues.length - 1];
  const base: number = isRebased ? portfolioValues[0].absoluteValue : last.investedCapital;
  const growthAbsolute: number = lastValue - base;
  return {growthAbsolute, growthRelative: relativeTo(growthAbsolute, base)};
}
