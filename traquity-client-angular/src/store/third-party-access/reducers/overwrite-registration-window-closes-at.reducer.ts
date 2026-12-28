import {ThirdPartyAccessState} from '../third-party-access.state';

export function overwriteRegistrationWindowClosesAt(state: ThirdPartyAccessState,
                                                    registrationWindowClosesAt: string | null): ThirdPartyAccessState {
  return {
    ...state,
    registrationWindowClosesAt
  };
}
