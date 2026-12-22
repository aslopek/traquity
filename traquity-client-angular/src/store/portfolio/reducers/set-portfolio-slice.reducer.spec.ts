import {beforeEach, describe, expect, it} from '@jest/globals';
import {SetPortfoliosSliceActionArgs} from '../portfolio.actions';
import {initialState} from '../portfolio.reducer';
import {PortfolioState} from '../portfolio.state';
import {setPortfolioSliceReducer} from './set-portfolio-slice.reducer';

describe('setPortfolioSliceReducer', (): void => {
  let state: PortfolioState;
  let actionArgs: SetPortfoliosSliceActionArgs;

  beforeEach((): void => {
    state = {
      ...initialState,
      selectedPortfolioCurrency: 'USD'
    };
    actionArgs = {
      portfolios: [],
      selectedPortfolioIds: [],
      selectedTabIndex: initialState.selectedTabIndex,
      dividend: initialState.dividend,
      position: initialState.position,
      returns: initialState.returns
    };
  });

  it('falls back to the default currency when there are no portfolios', (): void => {
    expect(setPortfolioSliceReducer(state, actionArgs)).toEqual({
      ...initialState,
      portfolios: [],
      initialized: true,
      selectedPortfolioCurrency: 'EUR',
      selectedPortfolioIds: []
    });
  });

  it('falls back to the default currency and drops the selection when the selected portfolios no longer exist', (): void => {
    actionArgs.selectedPortfolioIds = [7];

    expect(setPortfolioSliceReducer(state, actionArgs)).toEqual({
      ...initialState,
      portfolios: [],
      initialized: true,
      selectedPortfolioCurrency: 'EUR',
      selectedPortfolioIds: []
    });
  });
});
