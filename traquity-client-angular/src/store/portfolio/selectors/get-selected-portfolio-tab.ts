import {PortfolioState} from '../portfolio.state';
import {PortfolioTab, tabIndexDividends, tabIndexPerformance, tabIndexPositions, tabIndexTransactions} from '../portfolio-tabs';

export type GetSelectedTabState = Pick<PortfolioState, 'selectedTabIndex'>;

export function getSelectedPortfolioTab(state: GetSelectedTabState): PortfolioTab {
  const index: number = state.selectedTabIndex;

  switch (index) {
    case tabIndexPositions:
      return {
        tab: 'positions',
        index: tabIndexPositions
      };
    case tabIndexDividends:
      return {
        tab: 'dividends',
        index: tabIndexDividends
      };
    case tabIndexPerformance:
      return {
        tab: 'performance',
        index: tabIndexPerformance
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
