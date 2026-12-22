import {PortfolioState} from '../../portfolio.state';

export type GetIncludeSpecialDividendsState = {
  dividend: Pick<PortfolioState['dividend'], 'includeSpecialDividends'>
};

export function getIncludeSpecialDividends(state: GetIncludeSpecialDividendsState): boolean {
  return state.dividend.includeSpecialDividends;
}
