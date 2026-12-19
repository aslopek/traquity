import {Actions, ofType} from '@ngrx/effects';
import {Observable, tap} from 'rxjs';
import {UpdateBridgeService} from '../../../bridge/update-bridge.service';
import {UpdateActions} from '../update.actions';

export type RestartToUpdateEffectArgs = {
  actions$: Actions
  updateBridgeService: Pick<UpdateBridgeService, 'restartToUpdate'>
};

export function restartToUpdate(effectArgs: RestartToUpdateEffectArgs): Observable<unknown> {
  const {actions$, updateBridgeService} = effectArgs;
  return actions$.pipe(
    ofType(UpdateActions.restartToUpdate),
    tap((): void => updateBridgeService.restartToUpdate())
  );
}
