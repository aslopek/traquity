import {beforeEach, describe, expect, it} from '@jest/globals';
import {initialState} from '../update.reducer';
import {UpdateState} from '../update.state';
import {isUpdateReadySelector} from './is-update-ready.selector';

describe('isUpdateReadySelector', (): void => {
  let state: UpdateState;

  beforeEach((): void => {
    state = {
      ...initialState,
      download: {
        status: 'ready'
      }
    };
  });

  it('is true once the update is ready', (): void => {
    expect(isUpdateReadySelector(state)).toBe(true);
  });

  it('is false while the download runs', (): void => {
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

    expect(isUpdateReadySelector(state)).toBe(false);
  });

  it('is false without a download', (): void => {
    state = {
      ...state,
      download: null
    };

    expect(isUpdateReadySelector(state)).toBe(false);
  });
});
