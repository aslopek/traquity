import {ThirdPartyAccessState} from '../third-party-access.state';

export function getRegistrationWindowClosesAtSelector(state: Pick<ThirdPartyAccessState, 'registrationWindowClosesAt'>): string | null {
  return state.registrationWindowClosesAt;
}
