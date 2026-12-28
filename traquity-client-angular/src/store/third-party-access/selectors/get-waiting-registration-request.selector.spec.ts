import {beforeEach, describe, expect, it} from '@jest/globals';
import {registrationRequestReadFactory} from '../../../testing/registration-request-read.factory';
import {initialState} from '../third-party-access.reducer';
import {ThirdPartyAccessState} from '../third-party-access.state';
import {getWaitingRegistrationRequestSelector} from './get-waiting-registration-request.selector';

describe('getWaitingRegistrationRequestSelector', (): void => {
  let state: ThirdPartyAccessState;

  beforeEach((): void => {
    state = {
      ...initialState,
      registrationRequests: [
        registrationRequestReadFactory({id: 7}),
        registrationRequestReadFactory({id: 8})
      ]
    };
  });

  it('returns the first waiting request', (): void => {
    expect(getWaitingRegistrationRequestSelector(state)).toEqual(registrationRequestReadFactory({id: 7}));
  });

  it('returns null while no request waits', (): void => {
    state = {
      ...state,
      registrationRequests: []
    };

    expect(getWaitingRegistrationRequestSelector(state)).toBeNull();
  });
});
