import {PortfolioState} from '../../portfolio.state';

export type GetUsePurchaseValuesState = {
  holding: Pick<PortfolioState['holding'], 'usePurchaseValues'>
};

export function getUsePurchaseValues(state: GetUsePurchaseValuesState): boolean {
  return state.holding.usePurchaseValues;
}
