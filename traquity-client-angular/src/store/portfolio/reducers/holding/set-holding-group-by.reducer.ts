import {PortfolioState} from '../../portfolio.state';
import {SetHoldingGroupByActionArgs} from '../../portfolio.actions';

export function setHoldingGroupByReducer(state: Readonly<PortfolioState>, actionArgs: SetHoldingGroupByActionArgs): PortfolioState {
  if (state.holding.groupBy === actionArgs.groupBy) {
    return state;
  }

  return {
    ...state,
    holding: {
      ...state.holding,
      groupBy: actionArgs.groupBy
    }
  };
}
