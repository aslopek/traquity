import {Actions, ofType} from '@ngrx/effects';
import {concatLatestFrom} from '@ngrx/operators';
import {Action, Store} from '@ngrx/store';
import {catchError, exhaustMap, filter, map, Observable, of} from 'rxjs';
import {UpdateBridgeService} from '../../../bridge/update-bridge.service';
import {AvailableUpdate, UpdateDownloadOutcome} from '../../../bridge/update-bridge.type';
import {AppState} from '../../app.state';
import {UpdateActions} from '../update.actions';
import {getAvailableUpdate} from '../update.selector';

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
    map(([, availableUpdate]: [Action, AvailableUpdate | null]): AvailableUpdate | null => availableUpdate),
    filter((availableUpdate: AvailableUpdate | null): availableUpdate is AvailableUpdate => availableUpdate != null),
    exhaustMap(({version}: AvailableUpdate): Observable<Action> => updateBridgeService.downloadUpdate().pipe(
      map((outcome: UpdateDownloadOutcome): Action => {
        switch (outcome.status) {
          case 'completed':
            return UpdateActions.updateDownloadCompleted();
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
