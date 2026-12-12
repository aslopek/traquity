import {inject} from '@angular/core';
import {MatDialogRef} from '@angular/material/dialog';
import {signalStore, withMethods} from '@ngrx/signals';
import {RxMethod} from '@ngrx/signals/rxjs-interop';
import {Store} from '@ngrx/store';
import {UpdateBridgeService} from '../../../../../bridge/update-bridge.service';
import {ReadableSignalStore} from '../../../../../common/types/signal-store.type';
import {AppState} from '../../../../../store/app.state';
import {downloadUpdate} from './effects/download-update';

export type UpdateDialogMethods = {
  download: () => void
};

export type ReadableUpdateDialogStore = ReadableSignalStore<{}, {}, UpdateDialogMethods>;

export const updateDialogStore = signalStore(
  withMethods((): UpdateDialogMethods => {
    const bridge: UpdateBridgeService = inject(UpdateBridgeService);
    const globalStore: Store<AppState> = inject(Store);
    const dialogRef: MatDialogRef<unknown> = inject(MatDialogRef);

    const downloadMethod: RxMethod<void> = downloadUpdate(bridge, globalStore, dialogRef);
    return {
      download: (): void => {
        downloadMethod();
      }
    };
  })
);
