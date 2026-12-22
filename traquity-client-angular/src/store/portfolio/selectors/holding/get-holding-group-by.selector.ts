import {PortfolioState} from '../../portfolio.state';
import {HoldingGroupBy} from '../../holding-grouping/holding-group.type';

export type GetHoldingGroupByState = {
  holding: Pick<PortfolioState['holding'], 'groupBy'>
};

export function getHoldingGroupBy(state: GetHoldingGroupByState): HoldingGroupBy {
  return state.holding.groupBy;
}
