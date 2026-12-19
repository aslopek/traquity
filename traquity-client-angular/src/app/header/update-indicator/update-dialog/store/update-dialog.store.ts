import {inject} from '@angular/core';
import {MatDialogRef} from '@angular/material/dialog';
import {signalStore, withHooks, withMethods, withState} from '@ngrx/signals';
import {RxMethod} from '@ngrx/signals/rxjs-interop';
import {Store} from '@ngrx/store';
import {UpdateBridgeService} from '../../../../../bridge/update-bridge.service';
import {UpdateInstallation} from '../../../../../bridge/update-bridge.type';
import {ReadableSignalStore, WritableSignalStore} from '../../../../../common/types/signal-store.type';
import {AppState} from '../../../../../store/app.state';
import {loadInstallation} from './effects/load-installation';
import {setKeepJavaRuntime} from './methods/set-keep-java-runtime';
import {update} from './methods/update';

export type UpdateDialogState = {
  /** What the installation allows, `null` until the main process answered or when it has no answer. */
  installation: UpdateInstallation | null
  keepJavaRuntime: boolean
};

export type UpdateDialogMethods = {
  setKeepJavaRuntime: (keep: boolean) => void
  update: () => void
};

export type ReadableUpdateDialogStore = ReadableSignalStore<UpdateDialogState, {}, UpdateDialogMethods>;

export const initialState: UpdateDialogState = {
  installation: null,
  keepJavaRuntime: false
} as const;

export const updateDialogStore = signalStore(
  withState(initialState),
  withMethods((signalStore: WritableSignalStore<UpdateDialogState>): UpdateDialogMethods => {
    const globalStore: Store<AppState> = inject(Store);
    const dialogRef: MatDialogRef<unknown> = inject(MatDialogRef);
    return {
      setKeepJavaRuntime: (keep: boolean): void => setKeepJavaRuntime(signalStore, keep),
      update: (): void => update(signalStore, globalStore, dialogRef)
    };
  }),
  withHooks({
    onInit: (signalStore: WritableSignalStore<UpdateDialogState>): void => {
      const bridge: UpdateBridgeService = inject(UpdateBridgeService);
      const loadInstallationMethod: RxMethod<void> = loadInstallation(signalStore, bridge);
      loadInstallationMethod();
    }
  })
);
