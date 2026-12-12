import {beforeEach, describe, expect, it} from '@jest/globals';
import {AvailableUpdate} from '../../../bridge/update-bridge.type';
import {initialState} from '../update.reducer';
import {UpdateState} from '../update.state';
import {getAvailableUpdateSelector} from './get-available-update.selector';

describe('getAvailableUpdateSelector', (): void => {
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

  it('returns the available update', (): void => {
    expect(getAvailableUpdateSelector(state)).toEqual({
      version: '1.6.0',
      notes: '## Added',
      archiveSizeBytes: 160000000,
      platform: 'win32',
      arch: 'x64'
    } satisfies AvailableUpdate);
  });

  it('returns null without an available update', (): void => {
    state = {...state, availableUpdate: null};

    expect(getAvailableUpdateSelector(state)).toBeNull();
  });
});
