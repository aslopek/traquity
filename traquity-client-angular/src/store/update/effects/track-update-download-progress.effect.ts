import {Actions, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {EMPTY, map, Observable, switchMap} from 'rxjs';
import {UpdateBridgeService} from '../../../bridge/update-bridge.service';
import {UpdateDownloadProgress} from '../../../bridge/update-bridge.type';
import {AppActions} from '../../app.actions';
import {UpdateActions} from '../update.actions';

export type TrackUpdateDownloadProgressEffectArgs = {
  actions$: Actions
  updateBridgeService: Pick<UpdateBridgeService, 'available' | 'downloadProgress$'>
};

export function trackUpdateDownloadProgress(effectArgs: TrackUpdateDownloadProgressEffectArgs): Observable<Action> {
  const {actions$, updateBridgeService} = effectArgs;
  return actions$.pipe(
    ofType(AppActions.initialize),
    switchMap((): Observable<Action> => updateBridgeService.available
      ? updateBridgeService.downloadProgress$.pipe(
        map((progress: UpdateDownloadProgress): Action => UpdateActions.updateDownloadProgress({progress}))
      )
      : EMPTY)
  );
}
