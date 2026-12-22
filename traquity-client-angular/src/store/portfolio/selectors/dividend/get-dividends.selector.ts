import {PortfolioState} from '../../portfolio.state';
import {Dividends} from '../../../../gen/api/portfolio-dividend';

export type GetDividendsState = {
  dividend: Pick<PortfolioState['dividend'], 'dividends'>
};

export function getDividends(state: GetDividendsState): Dividends | null {
  return state.dividend.dividends;
}
