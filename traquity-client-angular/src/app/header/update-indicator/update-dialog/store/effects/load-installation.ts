import {patchState} from '@ngrx/signals';
import {RxMethod, rxMethod} from '@ngrx/signals/rxjs-interop';
import {catchError, EMPTY, Observable, pipe, switchMap, tap} from 'rxjs';
import {UpdateBridgeService} from '../../../../../../bridge/update-bridge.service';
import {UpdateInstallation} from '../../../../../../bridge/update-bridge.type';
import {WritableSignalStore} from '../../../../../../common/types/signal-store.type';
import {UpdateDialogState} from '../update-dialog.store';

export function loadInstallation(signalStore: WritableSignalStore<UpdateDialogState>,
                                 bridge: Pick<UpdateBridgeService, 'getInstallation'>): RxMethod<void> {
  return rxMethod<void>(loadInstallationPipe(signalStore, bridge));
}

export function loadInstallationPipe(signalStore: WritableSignalStore<UpdateDialogState>,
                                     bridge: Pick<UpdateBridgeService, 'getInstallation'>):
  (source$: Observable<void>) => Observable<UpdateInstallation | null> {
  return pipe(
    switchMap((): Observable<UpdateInstallation | null> => bridge.getInstallation().pipe(
      catchError((): Observable<never> => EMPTY)
    )),
    tap((installation: UpdateInstallation | null): void => patchState(signalStore, {installation}))
  );
}
