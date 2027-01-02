import {ThirdPartyAppRead} from '../../../gen/api/third-party-access';
import {ThirdPartyAccessState} from '../third-party-access.state';

export function overwriteThirdPartyApps(state: ThirdPartyAccessState, thirdPartyApps: ThirdPartyAppRead[]): ThirdPartyAccessState {
  return {
    ...state,
    thirdPartyApps
  };
}
