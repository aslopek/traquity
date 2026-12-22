import {PortfolioState} from '../../portfolio.state';
import {SetUseDividendGrossValuesActionArgs} from '../../portfolio.actions';

export function setUseDividendGrossValuesReducer(state: Readonly<PortfolioState>,
                                                 actionArgs: SetUseDividendGrossValuesActionArgs): PortfolioState {
  if (state.dividend.useGrossValues === actionArgs.useGrossValues) {
    return state;
  }

  return {
    ...state,
    dividend: {
      ...state.dividend,
      useGrossValues: actionArgs.useGrossValues
    }
  };
}
