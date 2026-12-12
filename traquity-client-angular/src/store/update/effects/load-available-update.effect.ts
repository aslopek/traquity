import {Actions, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {catchError, EMPTY, map, Observable, switchMap} from 'rxjs';
import {UpdateBridgeService} from '../../../bridge/update-bridge.service';
import {AvailableUpdate} from '../../../bridge/update-bridge.type';
import {AppActions} from '../../app.actions';
import {UpdateActions} from '../update.actions';

export type LoadAvailableUpdateEffectArgs = {
  actions$: Actions
  updateBridgeService: Pick<UpdateBridgeService, 'available' | 'getAvailableUpdate'>
};

export function loadAvailableUpdate(effectArgs: LoadAvailableUpdateEffectArgs): Observable<Action> {
  const {actions$, updateBridgeService} = effectArgs;
  return actions$.pipe(
    ofType(AppActions.initialize),
    switchMap((): Observable<Action> => updateBridgeService.available
      ? updateBridgeService.getAvailableUpdate().pipe(
        map((availableUpdate: AvailableUpdate | null): Action => UpdateActions.loadAvailableUpdateDone({availableUpdate})),
        catchError(() => EMPTY)
      )
      : EMPTY)
  );
}
