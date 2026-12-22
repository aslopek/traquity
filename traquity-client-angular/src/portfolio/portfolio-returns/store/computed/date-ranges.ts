import {Store} from '@ngrx/store';
import {AppState} from '../../../../store/app.state';
import {computed, Signal} from '@angular/core';
import {PortfolioReturns} from '../../../../gen/api/portfolio-returns';
import {portfolioReturns as portfolioReturnsSelector} from '../../../../store/portfolio/portfolio.selector';
import {format} from 'date-fns';
import {RebasedPortfolioValue} from './rebased-portfolio-value.type';

export type DateRanges = {
  firstDate: string
  firstDateInDateRange: string
  lastDateInDateRange: string
};

export function dateRanges(globalStore: Store<AppState>,
                           portfolioValuesSignal: Signal<RebasedPortfolioValue[]>): Signal<DateRanges> {
  const portfolioReturns: Signal<PortfolioReturns | null> = globalStore.selectSignal(portfolioReturnsSelector);

  return computed<DateRanges>((): DateRanges => {
    const portfolioValues = portfolioReturns()?.values ?? [];
    const filteredPortfolioValues: RebasedPortfolioValue[] = portfolioValuesSignal();

    if (portfolioValues.length === 0 || filteredPortfolioValues.length === 0) {
      return {
        firstDate: format(new Date(), 'yyyy-MM-dd'),
        firstDateInDateRange: format(new Date(), 'yyyy-MM-dd'),
        lastDateInDateRange: format(new Date(), 'yyyy-MM-dd')
      };
    }

    return {
      firstDate: portfolioValues[0].date,
      firstDateInDateRange: filteredPortfolioValues[0].date,
      lastDateInDateRange: filteredPortfolioValues[filteredPortfolioValues.length - 1].date,
    };
  });
}