import {PortfolioState} from '../portfolio.state';
import {PortfolioTab, tabIndexDividends, tabIndexReturns, tabIndexHoldings, tabIndexTransactions} from '../portfolio-tabs';

export type GetSelectedTabState = Pick<PortfolioState, 'selectedTabIndex'>;

export function getSelectedPortfolioTab(state: GetSelectedTabState): PortfolioTab {
  const index: number = state.selectedTabIndex;

  switch (index) {
    case tabIndexHoldings:
      return {
        tab: 'holdings',
        index: tabIndexHoldings
      };
    case tabIndexDividends:
      return {
        tab: 'dividends',
        index: tabIndexDividends
      };
    case tabIndexReturns:
      return {
        tab: 'returns',
        index: tabIndexReturns
      }
    case tabIndexTransactions:
      return {
        tab: 'transactions',
        index: tabIndexTransactions
      };
    default:
      return {
        tab: 'transactions',
        index: tabIndexTransactions
      };
  }
}
