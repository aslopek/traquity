import {RegistrationRequestRead} from '../../../gen/api/third-party-access';
import {ThirdPartyAccessState} from '../third-party-access.state';

export function getWaitingRegistrationRequestSelector(
  state: Pick<ThirdPartyAccessState, 'registrationRequests'>): RegistrationRequestRead | null {
  return state.registrationRequests[0] ?? null;
}
