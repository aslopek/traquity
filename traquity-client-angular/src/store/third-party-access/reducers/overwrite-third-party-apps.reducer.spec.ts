import {beforeEach, describe, expect, it} from '@jest/globals';
import {thirdPartyAppReadFactory} from '../../../testing/third-party-app-read.factory';
import {initialState} from '../third-party-access.reducer';
import {ThirdPartyAccessState} from '../third-party-access.state';
import {overwriteThirdPartyApps} from './overwrite-third-party-apps.reducer';

describe('overwriteThirdPartyApps', (): void => {
  let state: ThirdPartyAccessState;

  beforeEach((): void => {
    state = {
      ...initialState,
      thirdPartyApps: [thirdPartyAppReadFactory({id: 1})]
    };
  });

  it('replaces the third-party apps', (): void => {
    expect(overwriteThirdPartyApps(state, [thirdPartyAppReadFactory({id: 2})])).toEqual({
      ...initialState,
      thirdPartyApps: [thirdPartyAppReadFactory({id: 2})]
    } satisfies ThirdPartyAccessState);
  });
});
