import {Actions, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {catchError, EMPTY, map, Observable, switchMap} from 'rxjs';
import {ThirdPartyAccessApi, ThirdPartyAppRead} from '../../../gen/api/third-party-access';
import {AppActions} from '../../app.actions';
import {ThirdPartyAccessActions} from '../third-party-access.actions';

export type LoadThirdPartyAppsOnEffectArgs = {
  actions$: Actions
  thirdPartyAccessApi: Pick<ThirdPartyAccessApi, 'getThirdPartyApps'>
};

export function loadThirdPartyAppsOn(effectArgs: LoadThirdPartyAppsOnEffectArgs): Observable<Action> {
  const {actions$, thirdPartyAccessApi} = effectArgs;
  return actions$.pipe(
    ofType(
      AppActions.initialize,
      ThirdPartyAccessActions.registrationRequestDecided
    ),
    switchMap((): Observable<Action> => thirdPartyAccessApi.getThirdPartyApps().pipe(
      map((thirdPartyApps: ThirdPartyAppRead[]): Action => ThirdPartyAccessActions.loadThirdPartyAppsDone({thirdPartyApps})),
      catchError((): Observable<Action> => EMPTY)
    ))
  );
}
