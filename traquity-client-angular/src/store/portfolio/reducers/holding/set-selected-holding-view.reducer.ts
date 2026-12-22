import {PortfolioState} from '../../portfolio.state';
import {SetSelectedHoldingViewActionArgs} from '../../portfolio.actions';

export function setSelectedHoldingViewReducer(state: Readonly<PortfolioState>,
                                               actionArgs: SetSelectedHoldingViewActionArgs): PortfolioState {
  if (state.holding.selectedView === actionArgs.selectedView) {
    return state;
  }

  return {
    ...state,
    holding: {
      ...state.holding,
      selectedView: actionArgs.selectedView
    }
  };
}
