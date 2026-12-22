import {computed, Signal} from '@angular/core';
import {RebasedPortfolioValue} from './rebased-portfolio-value.type';
import {relativeTo} from './portfolio-values';
import {MonetaryRatio} from '../../../../common/types/monetary-ratio';
import {DateRangeGrowth, dateRangeGrowth} from './date-range-growth';

export type PortfolioReturnsKpis = {
  investedCapital: number
  cashPosition: number
  cashPositionRelative: MonetaryRatio
  valueAbsolute: number
  dateRange: DateRangeGrowth
};

const emptyKpis: PortfolioReturnsKpis = {
  investedCapital: 0,
  cashPosition: 0,
  cashPositionRelative: 0,
  valueAbsolute: 0,
  dateRange: {
    growthAbsolute: 0,
    growthRelative: 0
  }
} as const;

export function portfolioReturnsKpis(portfolioValuesSignal: Signal<RebasedPortfolioValue[]>,
                                     isRebasedSignal: Signal<boolean>): Signal<PortfolioReturnsKpis> {
  return computed<PortfolioReturnsKpis>((): PortfolioReturnsKpis => {
    const portfolioValues: RebasedPortfolioValue[] = portfolioValuesSignal();
    if (portfolioValues.length === 0) {
      return emptyKpis;
    }

    const first: RebasedPortfolioValue = portfolioValues[0];
    const last: RebasedPortfolioValue = portfolioValues[portfolioValues.length - 1];
    const isRebased: boolean = isRebasedSignal();

    return {
      investedCapital: isRebased ? last.investedCapital - first.investedCapital : last.investedCapital,
      cashPosition: last.cashPosition,
      cashPositionRelative: relativeTo(last.cashPosition, last.valueAbsolute),
      valueAbsolute: last.valueAbsolute,
      dateRange: dateRangeGrowth(portfolioValues, isRebased, last.valueAbsolute)
    };
  });
}
