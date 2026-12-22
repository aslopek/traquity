import {PortfolioState} from '../portfolio.state';
import {DeletePortfolioSuccessActionArgs} from '../portfolio.actions';
import {PortfolioRead} from '../../../gen/api/portfolio';
import {defaultCurrency} from '../default-currency';

export function deletePortfolioReducer(state: Readonly<PortfolioState>, actionArgs: DeletePortfolioSuccessActionArgs): PortfolioState {
  const {portfolioId} = actionArgs;
  if (portfolioId === undefined) {
    return state;
  }

  const portfolios: PortfolioRead[] = state.portfolios.filter(portfolio => portfolio.id !== portfolioId);
  const selectedPortfolioIds: number[] = state.selectedPortfolioIds.filter(id => id !== portfolioId);

  // deleted the last portfolio
  if (portfolios.length === 0) {
    return {
      ...state,
      portfolios: [],
      selectedPortfolioCurrency: defaultCurrency,
      selectedPortfolioIds: []
    }
  }

  // there are portfolios, but the last selected portfolio has been deleted
  if (selectedPortfolioIds.length === 0) {
    return {
      ...state,
      portfolios,
      selectedPortfolioCurrency: portfolios[0].currency,
      selectedPortfolioIds: [
        portfolios[0].id
      ]
    };
  }

  // there are still portfolios and there are still portfolios selected after the delete operation
  return {
    ...state,
    portfolios,
    selectedPortfolioIds
  };
}
