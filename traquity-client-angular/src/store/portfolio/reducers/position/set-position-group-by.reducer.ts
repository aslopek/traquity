import {PortfolioState} from '../../portfolio.state';
import {SetPositionGroupByActionArgs} from '../../portfolio.actions';

export function setPositionGroupByReducer(state: Readonly<PortfolioState>, actionArgs: SetPositionGroupByActionArgs): PortfolioState {
  if (state.position.groupBy === actionArgs.groupBy) {
    return state;
  }

  return {
    ...state,
    position: {
      ...state.position,
      groupBy: actionArgs.groupBy
    }
  };
}
