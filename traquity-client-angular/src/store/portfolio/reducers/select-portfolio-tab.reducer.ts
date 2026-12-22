import {PortfolioState} from '../portfolio.state';
import {SelectPortfolioTabActionArgs} from '../portfolio.actions';
import {tabIndexDividends, tabIndexPerformance, tabIndexPositions, tabIndexTransactions} from '../portfolio-tabs';

export function selectPortfolioTabReducer(state: Readonly<PortfolioState>, actionArgs: SelectPortfolioTabActionArgs): PortfolioState {
  const tab = actionArgs.tab.tab;

  if (state.selectedPortfolioIds.length > 1 && tab === 'transactions') {
    // cannot switch to transactions, when more than one portfolio is selected
    return state;
  }

  switch (tab) {
    case 'positions':
      return {
        ...state,
        selectedTabIndex: tabIndexPositions
      };
    case 'dividends':
      return {
        ...state,
        selectedTabIndex: tabIndexDividends
      };
    case 'performance':
      return {
        ...state,
        selectedTabIndex: tabIndexPerformance
      }
    case 'transactions':
      return {
        ...state,
        selectedTabIndex: tabIndexTransactions
      }
    default:
      return state;
  }
}