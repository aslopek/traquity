import {areas} from '../../../common/third-party-access/accesses-by-area';
import {ThirdPartyAppPermission, ThirdPartyAppRead} from '../../../gen/api/third-party-access';
import {ThirdPartyAccessState} from '../third-party-access.state';

export type GetThirdPartyAppsSelectorState = Pick<ThirdPartyAccessState, 'thirdPartyApps'>;

export function getThirdPartyAppsSelector(state: GetThirdPartyAppsSelectorState): ThirdPartyAppRead[] {
  return state.thirdPartyApps.map((thirdPartyApp: ThirdPartyAppRead): ThirdPartyAppRead => ({
    ...thirdPartyApp,
    permissions: [...thirdPartyApp.permissions]
      .sort((a: ThirdPartyAppPermission, b: ThirdPartyAppPermission): number => areas.indexOf(a.area) - areas.indexOf(b.area))
  }));
}
