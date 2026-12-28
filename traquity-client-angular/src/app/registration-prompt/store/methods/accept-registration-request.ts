import {Store} from '@ngrx/store';
import {ReadableSignalStore} from '../../../../common/types/signal-store.type';
import {Access, Area, ThirdPartyAppPermission, RegistrationRequestDecisionType} from '../../../../gen/api/third-party-access';
import {AppState} from '../../../../store/app.state';
import {ThirdPartyAccessActions} from '../../../../store/third-party-access/third-party-access.actions';
import {RegistrationPromptState} from '../registration-prompt.store';

export function acceptRegistrationRequest(signalStore: ReadableSignalStore<RegistrationPromptState>,
                                   globalStore: Pick<Store<AppState>, 'dispatch'>,
                                   requestId: number): void {
  const accessByArea: [Area, Access][] = Object.entries(signalStore.accessByArea()) as [Area, Access][];
  globalStore.dispatch(ThirdPartyAccessActions.decideRegistrationRequest({
    requestId,
    registrationRequestDecision: {
      decision: RegistrationRequestDecisionType.ACCEPT,
      permissions: accessByArea.map(([area, access]: [Area, Access]): ThirdPartyAppPermission => ({
        area,
        access
      }))
    }
  }));
}
