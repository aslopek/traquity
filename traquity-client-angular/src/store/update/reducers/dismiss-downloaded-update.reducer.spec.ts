import {beforeEach, describe, expect, it} from '@jest/globals';
import {initialState} from '../update.reducer';
import {UpdateState} from '../update.state';
import {dismissDownloadedUpdate} from './dismiss-downloaded-update.reducer';

describe('dismissDownloadedUpdate', (): void => {
  let state: UpdateState;

  beforeEach((): void => {
    state = {
      ...initialState,
      download: {
        status: 'completed'
      }
    };
  });

  it('removes the completed download', (): void => {
    expect(dismissDownloadedUpdate(state)).toEqual({
      availableUpdate: null,
      download: null
    } satisfies UpdateState);
  });

  it('returns the state unchanged while the download runs', (): void => {
    state = {
      ...state,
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

    const result: UpdateState = dismissDownloadedUpdate(state);

    expect(result).toEqual({
      availableUpdate: null,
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
    } satisfies UpdateState);

    expect(result).toBe(state);
  });
});
