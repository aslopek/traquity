import {PortfolioState} from '../portfolio.state';
import {PortfolioRead} from '../../../gen/api/portfolio';

export type GetAllPortfoliosByCurrencyState = Pick<PortfolioState, 'portfolios'>;
export type PortfoliosByCurrency = { [currency: string]: PortfolioRead[] };

export function getAllPortfoliosByCurrency(state: GetAllPortfoliosByCurrencyState): PortfoliosByCurrency {
  const result: PortfoliosByCurrency = {};
  for (const portfolio of state.portfolios) {
    if (result[portfolio.currency] === undefined) {
      result[portfolio.currency] = [];
    }
    result[portfolio.currency].push(portfolio);
  }
  return result;
}
