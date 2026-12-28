import {Store} from '@ngrx/store';
import {RegistrationRequestDecisionType} from '../../../../gen/api/third-party-access';
import {AppState} from '../../../../store/app.state';
import {ThirdPartyAccessActions} from '../../../../store/third-party-access/third-party-access.actions';

export function rejectRegistrationRequest(globalStore: Pick<Store<AppState>, 'dispatch'>, requestId: number): void {
  globalStore.dispatch(ThirdPartyAccessActions.decideRegistrationRequest({
    requestId,
    registrationRequestDecision: {decision: RegistrationRequestDecisionType.REJECT}
  }));
}
