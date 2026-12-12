import {beforeEach, describe, expect, it} from '@jest/globals';
import {initialState} from '../update.reducer';
import {UpdateState} from '../update.state';
import {failUpdateDownload} from './fail-update-download.reducer';

describe('failUpdateDownload', (): void => {
  let state: UpdateState;

  beforeEach((): void => {
    state = {
      ...initialState,
      download: {
        status: 'running',
        progress: {
          phase: 'downloading',
          receivedBytes: 40,
          totalBytes: 100,
          bytesPerSecond: 10,
          secondsRemaining: 6
        }
      }
    };
  });

  it('removes the running download', (): void => {
    expect(failUpdateDownload(state)).toEqual({
      availableUpdate: null,
      download: null
    } satisfies UpdateState);
  });

  it('returns the state unchanged once the download completed', (): void => {
    state = {
      ...state,
      download: {
        status: 'completed'
      }
    };

    const result: UpdateState = failUpdateDownload(state);

    expect(result).toEqual({
      availableUpdate: null,
      download: {
        status: 'completed'
      }
    } satisfies UpdateState);

    expect(result).toBe(state);
  });
});
