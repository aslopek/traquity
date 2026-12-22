import {PortfolioState} from '../portfolio.state';
import {tabIndexTransactions} from '../portfolio-tabs';

export type IsMultipleSelectionAllowedState = Pick<PortfolioState, 'selectedTabIndex'>;

export function multipleSelectionAllowed(state: IsMultipleSelectionAllowedState): boolean {
  return state.selectedTabIndex !== tabIndexTransactions;
}
