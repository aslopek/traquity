import {PortfolioState} from '../../portfolio.state';
import {Timespan} from '../../../../common/types/timespan';

export type GetDividendAggregationTimespanState = {
  dividend: Pick<PortfolioState['dividend'], 'aggregationTimespan'>
};

export function getDividendAggregationTimespan(state: GetDividendAggregationTimespanState): Timespan {
  return state.dividend.aggregationTimespan;
}
