import {Actions, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {catchError, exhaustMap, map, Observable, of} from 'rxjs';
import {ThirdPartyAccessApi} from '../../../gen/api/third-party-access';
import {ThirdPartyAccessActions} from '../third-party-access.actions';

export type CloseRegistrationWindowEffectArgs = {
  actions$: Actions
  thirdPartyAccessApi: Pick<ThirdPartyAccessApi, 'deleteRegistrationWindow'>
};

export function closeRegistrationWindow(effectArgs: CloseRegistrationWindowEffectArgs): Observable<Action> {
  const {actions$, thirdPartyAccessApi} = effectArgs;
  return actions$.pipe(
    ofType(ThirdPartyAccessActions.closeRegistrationWindow),
    exhaustMap((): Observable<Action> => thirdPartyAccessApi.deleteRegistrationWindow().pipe(
      map((): Action => ThirdPartyAccessActions.registrationWindowClosed()),
      catchError((): Observable<Action> => of(ThirdPartyAccessActions.closeRegistrationWindowFailed({
        message: 'The registration window could not be closed.'
      })))
    ))
  );
}
