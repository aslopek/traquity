import {PortfolioState} from '../portfolio.state';

export type GetSelectedPortfolioIdsState = Pick<PortfolioState, 'selectedPortfolioIds'>;

export function getSelectedPortfolioIds(state: GetSelectedPortfolioIdsState): number[] {
  return state.selectedPortfolioIds;
}
