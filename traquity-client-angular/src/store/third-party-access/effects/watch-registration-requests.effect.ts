import {Actions, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {filter, map, Observable, switchMap} from 'rxjs';
import {BackendSocketService} from '../../../socket/backend-socket.service';
import {TraQuityMessage} from '../../../socket/traquity-message.type';
import {AppActions} from '../../app.actions';
import {ThirdPartyAccessActions} from '../third-party-access.actions';

export type WatchRegistrationRequestsEffectArgs = {
  actions$: Actions
  backendSocket: Pick<BackendSocketService, 'messages'>
};

export function watchRegistrationRequests(effectArgs: WatchRegistrationRequestsEffectArgs): Observable<Action> {
  const {actions$, backendSocket} = effectArgs;
  return actions$.pipe(
    ofType(AppActions.initialize),
    switchMap((): Observable<TraQuityMessage> => backendSocket.messages()),
    filter(({subject}: TraQuityMessage): boolean => subject === 'registration-request'),
    map((): Action => ThirdPartyAccessActions.registrationRequestsChanged())
  );
}
