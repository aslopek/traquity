import {PortfolioState} from '../../portfolio.state';
import {SetDividendAggregationTimespanActionArgs} from '../../portfolio.actions';

export function setDividendAggregationTimespanReducer(state: Readonly<PortfolioState>, actionArgs: SetDividendAggregationTimespanActionArgs): PortfolioState {
  if (state.dividend.aggregationTimespan === actionArgs.timespan) {
    return state;
  }

  return {
    ...state,
    dividend: {
      ...state.dividend,
      aggregationTimespan: actionArgs.timespan
    }
  };
}
