import {PortfolioState} from '../../portfolio.state';
import {SetIncludeSpecialDividendsActionArgs} from '../../portfolio.actions';

export function setIncludeSpecialDividendsReducer(state: Readonly<PortfolioState>, actionArgs: SetIncludeSpecialDividendsActionArgs): PortfolioState {
  if (state.dividend.includeSpecialDividends === actionArgs.includeSpecialDividends) {
    return state;
  }

  return {
    ...state,
    dividend: {
      ...state.dividend,
      includeSpecialDividends: actionArgs.includeSpecialDividends
    }
  };
}
