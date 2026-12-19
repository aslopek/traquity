import {MatDialogRef} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {ReadableSignalStore} from '../../../../../../common/types/signal-store.type';
import {AppState} from '../../../../../../store/app.state';
import {UpdateActions} from '../../../../../../store/update/update.actions';
import {UpdateDialogState} from '../update-dialog.store';

/**
 * Requests the update with the dialog's choice about the Java runtime and closes the dialog.
 *
 * @param signalStore the dialog's state
 * @param globalStore receives the request
 * @param dialogRef the dialog to close
 */
export function update(signalStore: ReadableSignalStore<UpdateDialogState>,
                       globalStore: Pick<Store<AppState>, 'dispatch'>,
                       dialogRef: Pick<MatDialogRef<unknown>, 'close'>): void {
  globalStore.dispatch(UpdateActions.downloadUpdate({
    keepJavaRuntime: signalStore.keepJavaRuntime()
  }));
  dialogRef.close();
}
