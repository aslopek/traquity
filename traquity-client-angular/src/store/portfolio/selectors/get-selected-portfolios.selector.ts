import {PortfolioState} from '../portfolio.state';
import {PortfolioRead} from '../../../gen/api/portfolio';

export type GetSelectedPortfoliosState = Pick<PortfolioState, 'portfolios' | 'selectedPortfolioIds'>;

export function getSelectedPortfolios(state: GetSelectedPortfoliosState): PortfolioRead[] {
  const result: PortfolioRead[] = [];
  for (const portfolio of state.portfolios) {
    if (state.selectedPortfolioIds.includes(portfolio.id)) {
      result.push(portfolio);
    }
  }
  return result;
}
