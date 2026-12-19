import {Actions, ofType} from '@ngrx/effects';
import {concatLatestFrom} from '@ngrx/operators';
import {Action, Store} from '@ngrx/store';
import {catchError, exhaustMap, filter, map, Observable, of} from 'rxjs';
import {UpdateBridgeService} from '../../../bridge/update-bridge.service';
import {AvailableUpdate, UpdateDownloadOutcome} from '../../../bridge/update-bridge.type';
import {AppState} from '../../app.state';
import {UpdateActions} from '../update.actions';
import {getAvailableUpdate} from '../update.selector';

type DownloadUpdateAction = ReturnType<typeof UpdateActions.downloadUpdate>;

export type DownloadUpdateEffectArgs = {
  actions$: Actions
  store: Pick<Store<AppState>, 'select'>
  updateBridgeService: Pick<UpdateBridgeService, 'downloadUpdate'>
};

export function downloadUpdate(effectArgs: DownloadUpdateEffectArgs): Observable<Action> {
  const {actions$, store, updateBridgeService} = effectArgs;
  return actions$.pipe(
    ofType(UpdateActions.downloadUpdate),
    concatLatestFrom((): Observable<AvailableUpdate | null> => store.select(getAvailableUpdate)),
    filter((pair: [DownloadUpdateAction, AvailableUpdate | null]): pair is [DownloadUpdateAction, AvailableUpdate] => pair[1] != null),
    exhaustMap(([{keepJavaRuntime}, {version}]: [DownloadUpdateAction, AvailableUpdate]): Observable<Action> =>
      updateBridgeService.downloadUpdate(keepJavaRuntime).pipe(
        map((outcome: UpdateDownloadOutcome): Action => {
          switch (outcome.status) {
            case 'ready':
              return UpdateActions.updateReady();
            case 'unpackFailed':
              return UpdateActions.updateDownloadFailed({message: `TraQuity ${version} could not be unpacked.`});
            case 'unverified':
              return UpdateActions.updateDownloadFailed({message: `The download of TraQuity ${version} could not be verified.`});
            case 'failed':
              return UpdateActions.updateDownloadFailed({message: `The download of TraQuity ${version} failed.`});
          }
        }),
        catchError((): Observable<Action> => of(UpdateActions.updateDownloadFailed({
          message: `The download of TraQuity ${version} failed.`
        })))
      ))
  );
}
