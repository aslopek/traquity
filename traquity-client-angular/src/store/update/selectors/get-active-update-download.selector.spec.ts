import {beforeEach, describe, expect, it} from '@jest/globals';
import {initialState} from '../update.reducer';
import {UpdateState} from '../update.state';
import {ActiveUpdateDownload, getActiveUpdateDownloadSelector} from './get-active-update-download.selector';

describe('getActiveUpdateDownloadSelector', (): void => {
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

  it('returns the version of the available update and the progress of its running download', (): void => {
    expect(getActiveUpdateDownloadSelector(state)).toEqual({
      version: '1.6.0',
      progress: {
        phase: 'downloading',
        receivedBytes: 40,
        totalBytes: 100,
        bytesPerSecond: 10,
        secondsRemaining: 6
      }
    } satisfies ActiveUpdateDownload);
  });

  it('returns null without a download', (): void => {
    state = {
      ...state,
      download: null
    };

    expect(getActiveUpdateDownloadSelector(state)).toBeNull();
  });

  it('returns null once the download completed', (): void => {
    state = {
      ...state,
      download: {
        status: 'completed'
      }
    };

    expect(getActiveUpdateDownloadSelector(state)).toBeNull();
  });

  it('returns null without an available update', (): void => {
    state = {
      ...state,
      availableUpdate: null
    };

    expect(getActiveUpdateDownloadSelector(state)).toBeNull();
  });
});
