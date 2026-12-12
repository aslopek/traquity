import {beforeEach, describe, expect, it} from '@jest/globals';
import {initialState} from '../update.reducer';
import {UpdateState} from '../update.state';
import {overwriteAvailableUpdate} from './overwrite-available-update.reducer';

describe('overwriteAvailableUpdate', (): void => {
  let state: UpdateState;

  beforeEach((): void => {
    state = {...initialState};
  });

  it('sets an available update', (): void => {
    const result: UpdateState = overwriteAvailableUpdate(state, {
      version: '1.6.0',
      notes: '## Added',
      archiveSizeBytes: 160000000,
      platform: 'win32',
      arch: 'x64'
    });

    expect(result).toEqual({
      availableUpdate: {
        version: '1.6.0',
        notes: '## Added',
        archiveSizeBytes: 160000000,
        platform: 'win32',
        arch: 'x64'
      },
      download: null
    } satisfies UpdateState);
  });

  it('removes an available update', (): void => {
    state = {
      ...state,
      availableUpdate: {
        version: '1.6.0',
        notes: '## Added',
        archiveSizeBytes: 160000000,
        platform: 'win32',
        arch: 'x64'
      }
    };

    expect(overwriteAvailableUpdate(state, null)).toEqual({
      availableUpdate: null,
      download: null
    } satisfies UpdateState);
  });
});
