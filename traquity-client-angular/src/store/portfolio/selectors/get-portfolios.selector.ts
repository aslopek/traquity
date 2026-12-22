import {PortfolioState} from '../portfolio.state';
import {PortfolioRead} from '../../../gen/api/portfolio';

export type GetPortfoliosState = Pick<PortfolioState, 'portfolios'>;

export function getPortfolios(state: GetPortfoliosState): PortfolioRead[] {
  return state.portfolios;
}
