import {RegistrationRequestRead} from '../../../gen/api/third-party-access';
import {ThirdPartyAccessState} from '../third-party-access.state';

/**
 * Replaces the waiting registration requests. A waiting request closes the registration window.
 *
 * @param state the current state
 * @param registrationRequests the requests that are waiting now
 * @returns the state with the requests
 */
export function overwriteRegistrationRequests(state: ThirdPartyAccessState,
                                              registrationRequests: RegistrationRequestRead[]): ThirdPartyAccessState {
  return {
    ...state,
    registrationRequests,
    registrationWindowClosesAt: registrationRequests.length > 0 ? null : state.registrationWindowClosesAt
  };
}
