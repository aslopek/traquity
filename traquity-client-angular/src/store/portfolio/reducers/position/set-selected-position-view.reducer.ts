import {PortfolioState} from '../../portfolio.state';
import {SetSelectedPositionViewActionArgs} from '../../portfolio.actions';

export function setSelectedPositionViewReducer(state: Readonly<PortfolioState>,
                                               actionArgs: SetSelectedPositionViewActionArgs): PortfolioState {
  if (state.position.selectedView === actionArgs.selectedView) {
    return state;
  }

  return {
    ...state,
    position: {
      ...state.position,
      selectedView: actionArgs.selectedView
    }
  };
}
