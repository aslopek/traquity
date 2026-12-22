import {beforeEach, describe, expect, it} from '@jest/globals';
import {PortfolioRead} from '../../../gen/api/portfolio';
import {portfolioReadFactory} from '../../../testing/portfolio-read.factory';
import {DeletePortfolioSuccessActionArgs} from '../portfolio.actions';
import {initialState} from '../portfolio.reducer';
import {PortfolioState} from '../portfolio.state';
import {deletePortfolioReducer} from './delete-portfolio.reducer';

describe('deletePortfolioReducer', (): void => {
  let remainingPortfolio: PortfolioRead;
  let deletedPortfolio: PortfolioRead;
  let state: PortfolioState;
  let actionArgs: DeletePortfolioSuccessActionArgs;

  beforeEach((): void => {
    remainingPortfolio = portfolioReadFactory({
      id: 1,
      currency: 'CHF'
    });

    deletedPortfolio = portfolioReadFactory({
      id: 2,
      currency: 'USD'
    });

    state = {
      ...initialState,
      portfolios: [remainingPortfolio, deletedPortfolio],
      selectedPortfolioCurrency: 'CHF',
      selectedPortfolioIds: [1]
    };
    actionArgs = {portfolioId: 2};
  });

  it('keeps the selection when an unselected portfolio is deleted', (): void => {
    expect(deletePortfolioReducer(state, actionArgs)).toEqual({
      ...initialState,
      portfolios: [remainingPortfolio],
      selectedPortfolioCurrency: 'CHF',
      selectedPortfolioIds: [1]
    });
  });

  it('selects the first remaining portfolio and takes its currency when the last selected portfolio is deleted', (): void => {
    state = {
      ...state,
      selectedPortfolioCurrency: 'USD',
      selectedPortfolioIds: [2]
    };

    expect(deletePortfolioReducer(state, actionArgs)).toEqual({
      ...initialState,
      portfolios: [remainingPortfolio],
      selectedPortfolioCurrency: 'CHF',
      selectedPortfolioIds: [1]
    });
  });

  it('falls back to the default currency when the last portfolio is deleted', (): void => {
    state = {
      ...state,
      portfolios: [deletedPortfolio],
      selectedPortfolioCurrency: 'USD',
      selectedPortfolioIds: [2]
    };

    expect(deletePortfolioReducer(state, actionArgs)).toEqual({
      ...initialState,
      portfolios: [],
      selectedPortfolioCurrency: 'EUR',
      selectedPortfolioIds: []
    });
  });
});
