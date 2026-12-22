import {PortfolioState} from '../../portfolio.state';
import {SetSelectedDividendViewActionArgs} from '../../portfolio.actions';

export function setSelectedDividendViewReducer(state: Readonly<PortfolioState>,
                                               actionArgs: SetSelectedDividendViewActionArgs): PortfolioState {
  if (state.dividend.selectedView === actionArgs.selectedView) {
    return state;
  }

  return {
    ...state,
    dividend: {
      ...state.dividend,
      selectedView: actionArgs.selectedView
    }
  };
}
