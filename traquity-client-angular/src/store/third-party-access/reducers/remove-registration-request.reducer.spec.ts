import {beforeEach, describe, expect, it} from '@jest/globals';
import {registrationRequestReadFactory} from '../../../testing/registration-request-read.factory';
import {initialState} from '../third-party-access.reducer';
import {ThirdPartyAccessState} from '../third-party-access.state';
import {removeRegistrationRequest} from './remove-registration-request.reducer';

describe('removeRegistrationRequest', (): void => {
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

  it('removes the request with the id only', (): void => {
    expect(removeRegistrationRequest(state, 7)).toEqual({
      ...initialState,
      registrationRequests: [registrationRequestReadFactory({id: 8})]
    } satisfies ThirdPartyAccessState);
  });
});
