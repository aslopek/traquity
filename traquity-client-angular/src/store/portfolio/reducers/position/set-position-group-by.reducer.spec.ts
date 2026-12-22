import {beforeEach, describe, expect, it} from '@jest/globals';
import {setPositionGroupByReducer} from './set-position-group-by.reducer';
import {PortfolioState} from '../../portfolio.state';
import {SetPositionGroupByActionArgs} from '../../portfolio.actions';
import {initialState} from '../../portfolio.reducer';

describe('setPositionGroupByReducer', (): void => {
  let state: Readonly<PortfolioState>;
  let args: SetPositionGroupByActionArgs;

  beforeEach((): void => {
    state = {
      ...initialState
    };
    args = {groupBy: 'sector'};
  });

  it('sets the group-by value', (): void => {
    const result: PortfolioState = setPositionGroupByReducer(state, args);
    expect(result.position.groupBy).toBe('sector');
  });

  it('returns the same state object when the value is unchanged', (): void => {
    args = {groupBy: 'none'};
    const result: PortfolioState = setPositionGroupByReducer(state, args);
    expect(result).toBe(state);
  });
});
