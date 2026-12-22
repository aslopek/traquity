import {beforeEach, describe, expect, it} from '@jest/globals';
import {getHoldingGroupBy, GetHoldingGroupByState} from './get-holding-group-by.selector';
import {HoldingGroupBy} from '../../holding-grouping/holding-group.type';

describe('getHoldingGroupBy', (): void => {
  let state: GetHoldingGroupByState;

  beforeEach((): void => {
    state = {holding: {groupBy: 'sector'}};
  });

  it('returns the groupBy from state', (): void => {
    const result: HoldingGroupBy = getHoldingGroupBy(state);
    expect(result).toBe('sector');
  });

  it('returns none when state.holding.groupBy is none', (): void => {
    state = {holding: {groupBy: 'none'}};

    const result: HoldingGroupBy = getHoldingGroupBy(state);

    expect(result).toBe('none');
  });
});
