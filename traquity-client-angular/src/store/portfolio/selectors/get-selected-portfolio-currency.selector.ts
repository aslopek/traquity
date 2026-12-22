import {PortfolioState} from '../portfolio.state';

export type GetSelectedPortfolioCurrencyState = Pick<PortfolioState, 'selectedPortfolioCurrency'>;

export function getSelectedPortfolioCurrency(state: GetSelectedPortfolioCurrencyState): string {
  return state.selectedPortfolioCurrency;
}
