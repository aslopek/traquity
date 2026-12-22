import {computed, Signal} from '@angular/core';
import {PortfolioReturns} from '../../../../gen/api/portfolio-returns';
import {Store} from '@ngrx/store';
import {AppState} from '../../../../store/app.state';
import {portfolioReturns as portfolioReturnsSelector} from '../../../../store/portfolio/portfolio.selector';

export function extendedInternalRateOfReturn(globalStore: Store<AppState>): Signal<number> {
  const portfolioReturns: Signal<PortfolioReturns | null> = globalStore.selectSignal(portfolioReturnsSelector);
  return computed<number>((): number => {
    return portfolioReturns()?.extendedInternalRateOfReturn ?? 0;
  });
}