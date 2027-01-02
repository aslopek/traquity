import {Actions, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {catchError, EMPTY, map, Observable, switchMap} from 'rxjs';
import {RegistrationRequestRead, ThirdPartyAccessApi} from '../../../gen/api/third-party-access';
import {AppActions} from '../../app.actions';
import {ThirdPartyAccessActions} from '../third-party-access.actions';

export type LoadRegistrationRequestsOnEffectArgs = {
  actions$: Actions
  thirdPartyAccessApi: Pick<ThirdPartyAccessApi, 'getRegistrationRequests'>
};

export function loadRegistrationRequestsOn(effectArgs: LoadRegistrationRequestsOnEffectArgs): Observable<Action> {
  const {actions$, thirdPartyAccessApi} = effectArgs;
  return actions$.pipe(
    ofType(
      AppActions.initialize,
      ThirdPartyAccessActions.registrationRequestsChanged,
      ThirdPartyAccessActions.decideRegistrationRequestFailed
    ),
    switchMap((): Observable<Action> => thirdPartyAccessApi.getRegistrationRequests().pipe(
      map((registrationRequests: RegistrationRequestRead[]): Action =>
        ThirdPartyAccessActions.loadRegistrationRequestsDone({registrationRequests})),
      catchError((): Observable<Action> => EMPTY)
    ))
  );
}
