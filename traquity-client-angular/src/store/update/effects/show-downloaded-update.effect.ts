import {Actions, ofType} from '@ngrx/effects';
import {catchError, EMPTY, exhaustMap, Observable} from 'rxjs';
import {UpdateBridgeService} from '../../../bridge/update-bridge.service';
import {UpdateActions} from '../update.actions';

export type ShowDownloadedUpdateEffectArgs = {
  actions$: Actions
  updateBridgeService: Pick<UpdateBridgeService, 'showDownloadInFolder'>
};

export function showDownloadedUpdate(effectArgs: ShowDownloadedUpdateEffectArgs): Observable<void> {
  const {actions$, updateBridgeService} = effectArgs;
  return actions$.pipe(
    ofType(UpdateActions.showDownloadedUpdate),
    exhaustMap((): Observable<void> => updateBridgeService.showDownloadInFolder().pipe(
      catchError((): Observable<never> => EMPTY)
    ))
  );
}
