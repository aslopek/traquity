import {PortfolioState} from '../../portfolio.state';

export type GetUseDividendGrossValuesState = {
  dividend: Pick<PortfolioState['dividend'], 'useGrossValues'>
};

export function getUseDividendGrossValues(state: GetUseDividendGrossValuesState): boolean {
  return state.dividend.useGrossValues;
}
