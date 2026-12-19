import {beforeEach, describe, expect, it} from '@jest/globals';
import {initialState} from '../update.reducer';
import {UpdateState} from '../update.state';
import {markUpdateReady} from './mark-update-ready.reducer';

describe('markUpdateReady', (): void => {
  let state: UpdateState;

  beforeEach((): void => {
    state = {...initialState};
  });

  it('returns the state unchanged while no download runs', (): void => {
    const result: UpdateState = markUpdateReady(state);

    expect(result).toEqual({
      availableUpdate: null,
      download: null
    } satisfies UpdateState);

    expect(result).toBe(state);
  });

  it('marks the running download as ready', (): void => {
    state = {
      ...state,
      download: {
        status: 'running',
        progress: {
          phase: 'unpacking',
          receivedBytes: 0,
          totalBytes: null,
          bytesPerSecond: 0,
          secondsRemaining: null
        }
      }
    };

    expect(markUpdateReady(state)).toEqual({
      availableUpdate: null,
      download: {
        status: 'ready'
      }
    } satisfies UpdateState);
  });
});
