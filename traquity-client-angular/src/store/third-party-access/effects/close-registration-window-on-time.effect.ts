import {Actions, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {map, Observable, switchMap, timer} from 'rxjs';
import {RegistrationWindowOpenedActionArgs, ThirdPartyAccessActions} from '../third-party-access.actions';

export type CloseRegistrationWindowOnTimeEffectArgs = {
  actions$: Actions
};

export function closeRegistrationWindowOnTime(effectArgs: CloseRegistrationWindowOnTimeEffectArgs): Observable<Action> {
  const {actions$} = effectArgs;
  return actions$.pipe(
    ofType(ThirdPartyAccessActions.registrationWindowOpened),
    switchMap(({closesAt}: RegistrationWindowOpenedActionArgs): Observable<Action> => timer(new Date(closesAt)).pipe(
      map((): Action => ThirdPartyAccessActions.registrationWindowClosed())
    ))
  );
}
