import {PortfolioState} from '../../portfolio.state';
import {SetUsePositionBuyInValuesActionArgs} from '../../portfolio.actions';

export function setUsePositionBuyInValuesReducer(state: Readonly<PortfolioState>,
                                                 actionArgs: SetUsePositionBuyInValuesActionArgs): PortfolioState {
  if (state.position.useBuyIn === actionArgs.useBuyInValues) {
    return state;
  }

  return {
    ...state,
    position: {
      ...state.position,
      useBuyIn: actionArgs.useBuyInValues
    }
  };
}
