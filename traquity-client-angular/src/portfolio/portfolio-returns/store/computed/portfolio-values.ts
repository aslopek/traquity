import {ReadableSignalStore} from '../../../../common/types/signal-store.type';
import {PortfolioReturnsState} from '../portfolio-returns.store';
import {Store} from '@ngrx/store';
import {AppState} from '../../../../store/app.state';
import {computed, Signal} from '@angular/core';
import {PortfolioReturns, PortfolioValue} from '../../../../gen/api/portfolio-returns';
import {DataRange, fromDateRange} from '../../../../common/types/data-range';
import {portfolioReturns as portfolioReturnsSelector} from '../../../../store/portfolio/portfolio.selector';
import {format} from 'date-fns';
import {RebasedPortfolioValue} from './rebased-portfolio-value.type';
import {MonetaryRatio} from '../../../../common/types/monetary-ratio';

export type PortfolioValuesResult = {
  values: RebasedPortfolioValue[]
  /** whether values is rebased against the data range's own start value; otherwise it reflects the portfolio's whole lifespan as-is */
  isRebased: boolean
};

export function relativeTo(numerator: number, baseline: number): MonetaryRatio {
  if (baseline < 0) {
    return 'none';
  }
  if (baseline > 0) {
    return numerator / baseline;
  }
  return numerator === 0 ? 0 : 'infinity';
}

function cashAdjustedAbsoluteValue(item: PortfolioValue, addCashToAbsoluteValue: boolean): number {
  return addCashToAbsoluteValue ? item.absoluteValue + item.cashPosition : item.absoluteValue;
}

export function portfolioValues(signalStore: ReadableSignalStore<PortfolioReturnsState>, globalStore: Store<AppState>): Signal<PortfolioValuesResult> {
  const dateRange: Signal<DataRange> = signalStore.dataRange;
  const portfolioReturns: Signal<PortfolioReturns | null> = globalStore.selectSignal(portfolioReturnsSelector);
  const addCashToAbsoluteValue: Signal<boolean> = signalStore.addCashToAbsoluteValue;

  return computed<PortfolioValuesResult>((): PortfolioValuesResult => {
    const allValues: PortfolioValue[] = portfolioReturns()?.values ?? [];
    if (allValues.length === 0) {
      return {values: [], isRebased: false};
    }

    const minimumDate: string = format(fromDateRange(dateRange()), 'yyyy-MM-dd');
    const filtered: PortfolioValue[] = allValues.filter(item => item.date >= minimumDate);
    if (filtered.length <= 1 || filtered.length === allValues.length) {
      const values: RebasedPortfolioValue[] = filtered.map((item: PortfolioValue): RebasedPortfolioValue => {
        const absoluteValue: number = cashAdjustedAbsoluteValue(item, addCashToAbsoluteValue());
        const growthAbsolute: number = absoluteValue - item.investedCapital;
        return {
          date: item.date,
          investedCapital: item.investedCapital,
          cashPosition: item.cashPosition,
          absoluteValue,
          growthAbsolute,
          growthRelative: relativeTo(growthAbsolute, item.investedCapital)
        };
      });
      return {values, isRebased: false};
    }

    const baselineAbsoluteValue: number = cashAdjustedAbsoluteValue(filtered[0], addCashToAbsoluteValue());

    const values: RebasedPortfolioValue[] = filtered.map((item: PortfolioValue, index: number): RebasedPortfolioValue => {
      if (index === 0) {
        return {
          date: item.date,
          investedCapital: item.investedCapital,
          cashPosition: item.cashPosition,
          absoluteValue: baselineAbsoluteValue,
          growthAbsolute: 0,
          growthRelative: 0
        };
      }

      const absoluteValue: number = cashAdjustedAbsoluteValue(item, addCashToAbsoluteValue());
      const growthAbsolute: number = absoluteValue - baselineAbsoluteValue;

      return {
        date: item.date,
        investedCapital: item.investedCapital,
        cashPosition: item.cashPosition,
        absoluteValue,
        growthAbsolute,
        growthRelative: relativeTo(growthAbsolute, baselineAbsoluteValue)
      };
    });
    return {values, isRebased: true};
  });
}
