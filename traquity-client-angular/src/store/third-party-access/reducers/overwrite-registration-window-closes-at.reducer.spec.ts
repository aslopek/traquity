import {beforeEach, describe, expect, it} from '@jest/globals';
import {initialState} from '../third-party-access.reducer';
import {ThirdPartyAccessState} from '../third-party-access.state';
import {overwriteRegistrationWindowClosesAt} from './overwrite-registration-window-closes-at.reducer';

describe('overwriteRegistrationWindowClosesAt', (): void => {
  let state: ThirdPartyAccessState;

  beforeEach((): void => {
    state = {...initialState};
  });

  it('sets when the registration window closes', (): void => {
    expect(overwriteRegistrationWindowClosesAt(state, '2026-12-20T10:02:00Z')).toEqual({
      ...initialState,
      registrationWindowClosesAt: '2026-12-20T10:02:00Z'
    } satisfies ThirdPartyAccessState);
  });

  it('closes the registration window', (): void => {
    state = {
      ...state,
      registrationWindowClosesAt: '2026-12-20T10:02:00Z'
    };

    expect(overwriteRegistrationWindowClosesAt(state, null)).toEqual({
      ...initialState,
      registrationWindowClosesAt: null
    } satisfies ThirdPartyAccessState);
  });
});
