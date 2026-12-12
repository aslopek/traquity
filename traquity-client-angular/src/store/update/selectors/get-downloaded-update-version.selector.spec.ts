import {beforeEach, describe, expect, it} from '@jest/globals';
import {initialState} from '../update.reducer';
import {UpdateState} from '../update.state';
import {getDownloadedUpdateVersionSelector} from './get-downloaded-update-version.selector';

describe('getDownloadedUpdateVersionSelector', (): void => {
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
      },
      download: {
        status: 'completed'
      }
    };
  });

  it('returns the version of the available update once its download completed', (): void => {
    expect(getDownloadedUpdateVersionSelector(state)).toBe('1.6.0');
  });

  it('returns null while the download runs', (): void => {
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

    expect(getDownloadedUpdateVersionSelector(state)).toBeNull();
  });

  it('returns null without a download', (): void => {
    state = {
      ...state,
      download: null
    };

    expect(getDownloadedUpdateVersionSelector(state)).toBeNull();
  });

  it('returns null without an available update', (): void => {
    state = {
      ...state,
      availableUpdate: null
    };

    expect(getDownloadedUpdateVersionSelector(state)).toBeNull();
  });
});
