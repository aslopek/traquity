import {PortfolioState} from '../../portfolio.state';
import {SetUseHoldingPurchaseValuesActionArgs} from '../../portfolio.actions';

export function setUseHoldingPurchaseValuesReducer(state: Readonly<PortfolioState>,
                                                    actionArgs: SetUseHoldingPurchaseValuesActionArgs): PortfolioState {
  if (state.holding.usePurchaseValues === actionArgs.usePurchaseValues) {
    return state;
  }

  return {
    ...state,
    holding: {
      ...state.holding,
      usePurchaseValues: actionArgs.usePurchaseValues
    }
  };
}
