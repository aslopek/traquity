import {beforeEach, describe, expect, it} from '@jest/globals';
import {initialState} from '../update.reducer';
import {UpdateState} from '../update.state';
import {applyUpdateDownloadProgress} from './apply-update-download-progress.reducer';

describe('applyUpdateDownloadProgress', (): void => {
  let state: UpdateState;

  beforeEach((): void => {
    state = {...initialState};
  });

  it('returns the state unchanged while no download runs', (): void => {
    const result: UpdateState = applyUpdateDownloadProgress(state, {
      phase: 'downloading',
      receivedBytes: 40,
      totalBytes: 100,
      bytesPerSecond: 10,
      secondsRemaining: 6
    });

    expect(result).toEqual({
      availableUpdate: null,
      download: null
    } satisfies UpdateState);

    expect(result).toBe(state);
  });

  it('applies the progress to the running download', (): void => {
    state = {
      ...state,
      download: {
        status: 'running',
        progress: {
          phase: 'downloading',
          receivedBytes: 0,
          totalBytes: null,
          bytesPerSecond: 0,
          secondsRemaining: null
        }
      }
    };

    const result: UpdateState = applyUpdateDownloadProgress(state, {
      phase: 'verifying',
      receivedBytes: 0,
      totalBytes: null,
      bytesPerSecond: 0,
      secondsRemaining: null
    });

    expect(result).toEqual({
      availableUpdate: null,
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
    } satisfies UpdateState);
  });

  it('returns the state unchanged once the download completed', (): void => {
    state = {
      ...state,
      download: {
        status: 'completed'
      }
    };

    const result: UpdateState = applyUpdateDownloadProgress(state, {
      phase: 'verifying',
      receivedBytes: 0,
      totalBytes: null,
      bytesPerSecond: 0,
      secondsRemaining: null
    });

    expect(result).toEqual({
      availableUpdate: null,
      download: {
        status: 'completed'
      }
    } satisfies UpdateState);

    expect(result).toBe(state);
  });
});
