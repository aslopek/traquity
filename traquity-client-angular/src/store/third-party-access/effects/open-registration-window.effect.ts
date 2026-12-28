import {Actions, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {catchError, exhaustMap, map, Observable, of} from 'rxjs';
import {RegistrationWindow, ThirdPartyAccessApi} from '../../../gen/api/third-party-access';
import {ThirdPartyAccessActions} from '../third-party-access.actions';

export type OpenRegistrationWindowEffectArgs = {
  actions$: Actions
  thirdPartyAccessApi: Pick<ThirdPartyAccessApi, 'createRegistrationWindow'>
};

export function openRegistrationWindow(effectArgs: OpenRegistrationWindowEffectArgs): Observable<Action> {
  const {actions$, thirdPartyAccessApi} = effectArgs;
  return actions$.pipe(
    ofType(ThirdPartyAccessActions.openRegistrationWindow),
    exhaustMap((): Observable<Action> => thirdPartyAccessApi.createRegistrationWindow().pipe(
      map(({closesAt}: RegistrationWindow): Action => ThirdPartyAccessActions.registrationWindowOpened({closesAt})),
      catchError((): Observable<Action> => of(ThirdPartyAccessActions.openRegistrationWindowFailed({
        message: 'The registration window could not be opened.'
      })))
    ))
  );
}
