import {beforeEach, describe, expect, it} from '@jest/globals';
import {initialState} from '../update.reducer';
import {UpdateState} from '../update.state';
import {completeUpdateDownload} from './complete-update-download.reducer';

describe('completeUpdateDownload', (): void => {
  let state: UpdateState;

  beforeEach((): void => {
    state = {...initialState};
  });

  it('returns the state unchanged while no download runs', (): void => {
    const result: UpdateState = completeUpdateDownload(state);

    expect(result).toEqual({
      availableUpdate: null,
      download: null
    } satisfies UpdateState);

    expect(result).toBe(state);
  });

  it('completes the running download', (): void => {
    state = {
      ...state,
      download: {
        status: 'running',
        progress: {
          phase: 'verifying',
          receivedBytes: 0,
          totalBytes: null,
          bytesPerSecond: 0,
          secondsRemaining: null
        }
      }
    };

    expect(completeUpdateDownload(state)).toEqual({
      availableUpdate: null,
      download: {
        status: 'completed'
      }
    } satisfies UpdateState);
  });
});
