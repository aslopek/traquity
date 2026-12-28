import {HttpErrorResponse, HttpStatusCode} from '@angular/common/http';
import {Actions, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {catchError, exhaustMap, map, Observable, of} from 'rxjs';
import {RegistrationRequestDecision, RegistrationRequestDecisionType, ThirdPartyAccessApi} from '../../../gen/api/third-party-access';
import {DecideRegistrationRequestActionArgs, ThirdPartyAccessActions} from '../third-party-access.actions';

export type DecideRegistrationRequestEffectArgs = {
  actions$: Actions
  thirdPartyAccessApi: Pick<ThirdPartyAccessApi, 'setRegistrationRequestDecision'>
};

export function decideRegistrationRequest(effectArgs: DecideRegistrationRequestEffectArgs): Observable<Action> {
  const {actions$, thirdPartyAccessApi} = effectArgs;
  return actions$.pipe(
    ofType(ThirdPartyAccessActions.decideRegistrationRequest),
    exhaustMap(({requestId, registrationRequestDecision}: DecideRegistrationRequestActionArgs): Observable<Action> =>
      thirdPartyAccessApi.setRegistrationRequestDecision(requestId, registrationRequestDecision).pipe(
        map((): Action => ThirdPartyAccessActions.registrationRequestDecided({requestId})),
        catchError((error: HttpErrorResponse): Observable<Action> => of(ThirdPartyAccessActions.decideRegistrationRequestFailed({
          message: failureMessage(registrationRequestDecision, error)
        })))
      ))
  );
}

function failureMessage({decision}: RegistrationRequestDecision, {status}: HttpErrorResponse): string {
  if (status === HttpStatusCode.NotFound) {
    return 'The registration request has expired.';
  }
  return decision === RegistrationRequestDecisionType.ACCEPT
    ? 'The registration request could not be accepted.'
    : 'The registration request could not be rejected.';
}
