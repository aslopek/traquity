import {RegistrationRequestRead} from '../../../gen/api/third-party-access';
import {ThirdPartyAccessState} from '../third-party-access.state';

export function removeRegistrationRequest(state: ThirdPartyAccessState, requestId: number): ThirdPartyAccessState {
  return {
    ...state,
    registrationRequests: state.registrationRequests.filter(({id}: RegistrationRequestRead): boolean => id !== requestId)
  };
}
