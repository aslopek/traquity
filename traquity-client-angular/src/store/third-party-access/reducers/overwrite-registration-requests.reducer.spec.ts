import {beforeEach, describe, expect, it} from '@jest/globals';
import {registrationRequestReadFactory} from '../../../testing/registration-request-read.factory';
import {initialState} from '../third-party-access.reducer';
import {ThirdPartyAccessState} from '../third-party-access.state';
import {overwriteRegistrationRequests} from './overwrite-registration-requests.reducer';

describe('overwriteRegistrationRequests', (): void => {
  let state: ThirdPartyAccessState;

  beforeEach((): void => {
    state = {
      ...initialState,
      registrationWindowClosesAt: '2026-12-20T10:02:00Z'
    };
  });

  it('sets the waiting requests and closes the registration window', (): void => {
    expect(overwriteRegistrationRequests(state, [registrationRequestReadFactory({id: 7})])).toEqual({
      ...initialState,
      registrationRequests: [registrationRequestReadFactory({id: 7})],
      registrationWindowClosesAt: null
    } satisfies ThirdPartyAccessState);
  });

  it('removes the requests that no longer wait and keeps the registration window open', (): void => {
    state = {
      ...state,
      registrationRequests: [registrationRequestReadFactory({id: 7})]
    };

    expect(overwriteRegistrationRequests(state, [])).toEqual({
      ...initialState,
      registrationRequests: [],
      registrationWindowClosesAt: '2026-12-20T10:02:00Z'
    } satisfies ThirdPartyAccessState);
  });
});
