import {patchState} from '@ngrx/signals';
import {WritableSignalStore} from '../../../../../../common/types/signal-store.type';
import {UpdateDialogState} from '../update-dialog.store';

export function setKeepJavaRuntime(signalStore: WritableSignalStore<UpdateDialogState>, keep: boolean): void {
  patchState(signalStore, {keepJavaRuntime: keep});
}
