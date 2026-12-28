import {beforeEach, describe, expect, it} from '@jest/globals';
import {Access, Area, ThirdPartyAppRead} from '../../../gen/api/third-party-access';
import {thirdPartyAppReadFactory} from '../../../testing/third-party-app-read.factory';
import {initialState} from '../third-party-access.reducer';
import {ThirdPartyAccessState} from '../third-party-access.state';
import {getThirdPartyAppsSelector} from './get-third-party-apps.selector';

describe('getThirdPartyAppsSelector', (): void => {
  let state: ThirdPartyAccessState;

  beforeEach((): void => {
    state = {
      ...initialState,
      thirdPartyApps: [
        thirdPartyAppReadFactory({
          id: 2,
          permissions: [
            {area: Area.OWN_SETTINGS, access: Access.READ_WRITE},
            {area: Area.SECURITIES, access: Access.READ},
            {area: Area.HOLDINGS, access: Access.READ}
          ]
        }),
        thirdPartyAppReadFactory({id: 1})
      ]
    };
  });

  it('returns the third-party apps with their permissions in the order of the areas', (): void => {
    expect(getThirdPartyAppsSelector(state)).toEqual([
      thirdPartyAppReadFactory({
        id: 2,
        permissions: [
          {area: Area.SECURITIES, access: Access.READ},
          {area: Area.HOLDINGS, access: Access.READ},
          {area: Area.OWN_SETTINGS, access: Access.READ_WRITE}
        ]
      }),
      thirdPartyAppReadFactory({id: 1})
    ] satisfies ThirdPartyAppRead[]);
  });
});
