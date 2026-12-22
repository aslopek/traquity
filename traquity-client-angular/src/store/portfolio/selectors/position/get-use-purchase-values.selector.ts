import {PortfolioState} from '../../portfolio.state';

export type GetUsePurchaseValuesState = {
  position: Pick<PortfolioState['position'], 'usePurchaseValues'>
};

export function getUsePurchaseValues(state: GetUsePurchaseValuesState): boolean {
  return state.position.usePurchaseValues;
}
