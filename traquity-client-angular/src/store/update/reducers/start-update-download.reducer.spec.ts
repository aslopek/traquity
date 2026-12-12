import {beforeEach, describe, expect, it} from '@jest/globals';
import {initialState} from '../update.reducer';
import {UpdateState} from '../update.state';
import {startUpdateDownload} from './start-update-download.reducer';

describe('startUpdateDownload', (): void => {
  let state: UpdateState;

  beforeEach((): void => {
    state = {
      ...initialState,
      availableUpdate: {
        version: '1.6.0',
        notes: '## Added',
        archiveSizeBytes: 160000000,
        platform: 'win32',
        arch: 'x64'
      }
    };
  });

  it('starts the download of the available update with an indeterminate progress', (): void => {
    expect(startUpdateDownload(state)).toEqual({
      availableUpdate: {
        version: '1.6.0',
        notes: '## Added',
        archiveSizeBytes: 160000000,
        platform: 'win32',
        arch: 'x64'
      },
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
    } satisfies UpdateState);
  });

  it('returns the state unchanged without an available update', (): void => {
    state = {
      ...state,
      availableUpdate: null
    };

    const result: UpdateState = startUpdateDownload(state);

    expect(result).toEqual({
      availableUpdate: null,
      download: null
    } satisfies UpdateState);

    expect(result).toBe(state);
  });
});
