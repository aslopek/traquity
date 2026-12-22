import {Store} from '@ngrx/store';
import {AppState} from '../../../../store/app.state';
import {computed, Signal} from '@angular/core';
import {PortfolioReturns} from '../../../../gen/api/portfolio-returns';
import {portfolioReturns as portfolioReturnsSelector} from '../../../../store/portfolio/portfolio.selector';
import {format} from 'date-fns';
import {RebasedPortfolioValue} from './rebased-portfolio-value.type';

export type DataRanges = {
  firstDate: string
  firstDateInDataRange: string
  lastDateInDataRange: string
};

export function dataRanges(globalStore: Store<AppState>,
                           portfolioValuesSignal: Signal<RebasedPortfolioValue[]>): Signal<DataRanges> {
  const portfolioReturns: Signal<PortfolioReturns | null> = globalStore.selectSignal(portfolioReturnsSelector);

  return computed<DataRanges>((): DataRanges => {
    const portfolioValues = portfolioReturns()?.values ?? [];
    const filteredPortfolioValues: RebasedPortfolioValue[] = portfolioValuesSignal();

    if (portfolioValues.length === 0 || filteredPortfolioValues.length === 0) {
      return {
        firstDate: format(new Date(), 'yyyy-MM-dd'),
        firstDateInDataRange: format(new Date(), 'yyyy-MM-dd'),
        lastDateInDataRange: format(new Date(), 'yyyy-MM-dd')
      };
    }

    return {
      firstDate: portfolioValues[0].date,
      firstDateInDataRange: filteredPortfolioValues[0].date,
      lastDateInDataRange: filteredPortfolioValues[filteredPortfolioValues.length - 1].date,
    };
  });
}