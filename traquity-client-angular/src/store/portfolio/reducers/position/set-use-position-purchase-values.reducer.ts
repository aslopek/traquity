import {PortfolioState} from '../../portfolio.state';
import {SetUsePositionPurchaseValuesActionArgs} from '../../portfolio.actions';

export function setUsePositionPurchaseValuesReducer(state: Readonly<PortfolioState>,
                                                    actionArgs: SetUsePositionPurchaseValuesActionArgs): PortfolioState {
  if (state.position.usePurchaseValues === actionArgs.usePurchaseValues) {
    return state;
  }

  return {
    ...state,
    position: {
      ...state.position,
      usePurchaseValues: actionArgs.usePurchaseValues
    }
  };
}
