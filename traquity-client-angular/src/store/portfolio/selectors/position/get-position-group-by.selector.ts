import {PortfolioState} from '../../portfolio.state';
import {PositionGroupBy} from '../../position-grouping/position-group.type';

export type GetPositionGroupByState = {
  position: Pick<PortfolioState['position'], 'groupBy'>
};

export function getPositionGroupBy(state: GetPositionGroupByState): PositionGroupBy {
  return state.position.groupBy;
}
