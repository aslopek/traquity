import {MatDialogRef} from '@angular/material/dialog';
import {concatLatestFrom} from '@ngrx/operators';
import {RxMethod, rxMethod} from '@ngrx/signals/rxjs-interop';
import {Store} from '@ngrx/store';
import {catchError, EMPTY, exhaustMap, filter, map, Observable, pipe, tap} from 'rxjs';
import {UpdateBridgeService} from '../../../../../../bridge/update-bridge.service';
import {AvailableUpdate, UpdateFolderOutcome} from '../../../../../../bridge/update-bridge.type';
import {AppState} from '../../../../../../store/app.state';
import {NotificationActions} from '../../../../../../store/notification/notification.actions';
import {UpdateActions} from '../../../../../../store/update/update.actions';
import {getAvailableUpdate} from '../../../../../../store/update/update.selector';

export function downloadUpdate(bridge: Pick<UpdateBridgeService, 'pickDownloadFolder'>,
                               globalStore: Pick<Store<AppState>, 'dispatch' | 'select'>,
                               dialogRef: Pick<MatDialogRef<unknown>, 'close'>): RxMethod<void> {
  return rxMethod<void>(downloadUpdatePipe(bridge, globalStore, dialogRef));
}

/**
 * Opens the folder picker for the download of the available update. A picked folder starts the download and closes the dialog. A
 * folder with too little free space raises an error notification and keeps the dialog open. Without an available update, nothing
 * happens.
 *
 * @param bridge opens the folder picker
 * @param globalStore provides the available update and receives the download request and the error notification
 * @param dialogRef the dialog to close once a folder is picked
 * @returns the pipe, emitting the outcome of every pick
 */
export function downloadUpdatePipe(bridge: Pick<UpdateBridgeService, 'pickDownloadFolder'>,
                                   globalStore: Pick<Store<AppState>, 'dispatch' | 'select'>,
                                   dialogRef: Pick<MatDialogRef<unknown>, 'close'>):
  (source$: Observable<void>) => Observable<UpdateFolderOutcome> {
  return pipe(
    concatLatestFrom((): Observable<AvailableUpdate | null> => globalStore.select(getAvailableUpdate)),
    map(([, availableUpdate]: [void, AvailableUpdate | null]): AvailableUpdate | null => availableUpdate),
    filter((availableUpdate: AvailableUpdate | null): availableUpdate is AvailableUpdate => availableUpdate != null),
    exhaustMap(({version}: AvailableUpdate): Observable<UpdateFolderOutcome> => bridge.pickDownloadFolder().pipe(
      catchError((): Observable<never> => EMPTY),
      tap((outcome: UpdateFolderOutcome): void => {
        switch (outcome.status) {
          case 'picked':
            globalStore.dispatch(UpdateActions.downloadUpdate());
            dialogRef.close();
            break;
          case 'insufficientSpace':
            globalStore.dispatch(NotificationActions.addError({
              message: `Not enough free space in ${outcome.folder} to download TraQuity ${version}.`
            }));
            break;
          case 'cancelled':
            break;
        }
      })
    ))
  );
}
