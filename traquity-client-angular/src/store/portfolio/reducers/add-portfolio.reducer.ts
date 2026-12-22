import {PortfolioState} from '../portfolio.state';
import {AddPortfolioSuccessActionArgs} from '../portfolio.actions';
import {tabIndexTransactions} from '../portfolio-tabs';

export function addPortfolioReducer(state: Readonly<PortfolioState>, actionArgs: AddPortfolioSuccessActionArgs): PortfolioState {
  const {portfolio} = actionArgs;

  return {
    ...state,
    portfolios: [
      ...state.portfolios,
      portfolio
    ],
    selectedPortfolioCurrency: portfolio.currency,
    selectedPortfolioIds: [
      portfolio.id
    ],
    selectedTabIndex: tabIndexTransactions
  };
}
