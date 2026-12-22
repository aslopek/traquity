import {beforeEach, describe, expect, it} from '@jest/globals';
import {setHoldingGroupByReducer} from './set-holding-group-by.reducer';
import {PortfolioState} from '../../portfolio.state';
import {SetHoldingGroupByActionArgs} from '../../portfolio.actions';
import {initialState} from '../../portfolio.reducer';

describe('setHoldingGroupByReducer', (): void => {
  let state: Readonly<PortfolioState>;
  let args: SetHoldingGroupByActionArgs;

  beforeEach((): void => {
    state = {
      ...initialState
    };
    args = {groupBy: 'sector'};
  });

  it('sets the group-by value', (): void => {
    const result: PortfolioState = setHoldingGroupByReducer(state, args);
    expect(result.holding.groupBy).toBe('sector');
  });

  it('returns the same state object when the value is unchanged', (): void => {
    args = {groupBy: 'none'};
    const result: PortfolioState = setHoldingGroupByReducer(state, args);
    expect(result).toBe(state);
  });
});
