import {PortfolioState} from '../portfolio.state';
import {TogglePortfolioSelectionActionArgs} from '../portfolio.actions';
import {PortfolioRead} from '../../../gen/api/portfolio';
import {multipleSelectionAllowed} from '../selectors/multiple-selection-allowed.selector';

export function togglePortfolioSelectionReducer(state: Readonly<PortfolioState>,
                                                actionArgs: TogglePortfolioSelectionActionArgs): PortfolioState {
  const portfolio: PortfolioRead | undefined = state.portfolios.find((item: PortfolioRead) => item.id === actionArgs.portfolioId)
  if (portfolio === undefined) {
    return state;
  }

  if (state.selectedPortfolioIds.includes(portfolio.id)) {
    return unselectPortfolio(state, portfolio.id);
  }
  return selectPortfolio(state, portfolio);
}

function selectPortfolio(state: Readonly<PortfolioState>, portfolio: PortfolioRead): PortfolioState {
  if (portfolio.currency !== state.selectedPortfolioCurrency || !multipleSelectionAllowed(state)) {
    return {
      ...state,
      selectedPortfolioCurrency: portfolio.currency,
      selectedPortfolioIds: [portfolio.id]
    }
  }

  return {
    ...state,
    selectedPortfolioIds: [
      ...state.selectedPortfolioIds,
      portfolio.id
    ]
  };
}

function unselectPortfolio(state: Readonly<PortfolioState>, portfolioId: number): PortfolioState {
  const newState: PortfolioState = {
    ...state,
    selectedPortfolioIds: state.selectedPortfolioIds.filter(id => id !== portfolioId)
  };

  if (newState.selectedPortfolioIds.length === 0) {
    return state;
  }
  return newState;
}

