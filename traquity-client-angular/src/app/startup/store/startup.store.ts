import {inject} from '@angular/core';
import {Router} from '@angular/router';
import {signalStore, withComputed, withMethods, withState} from '@ngrx/signals';
import {RxMethod} from '@ngrx/signals/rxjs-interop';
import {Store} from '@ngrx/store';
import {ReadableSignalStore, WritableSignalStore} from '../../../common/types/signal-store.type';
import {StartupBridgeService} from '../../../bridge/startup-bridge.service';
import {AuthState, StartupMode, StartupState} from '../../../bridge/startup-bridge.type';
import {AdminApi} from '../../../gen/api/admin';
import {AppState} from '../../../store/app.state';
import {BackendTokenService} from '../backend-token.service';
import {startBackend} from './effects/start-backend';
import {waitForBackend} from './effects/wait-for-backend';
import {enterConfigure} from './methods/enter-configure';
import {enterUnlock} from './methods/enter-unlock';
import {DatabaseSelection, selectDatabase} from './methods/select-database';
import {setStartupState} from './methods/set-startup-state';

/** Where the app currently is, distinct from `mode` (what the main process computed at start - see below). */
export type StartupPhase = 'booting' | 'configure' | 'insecure' | 'unlock';

export type StartupComputed = {};

export type StartupMethods = {
  enterConfigure: () => void
  enterUnlock: () => void
  selectDatabase: (selection: DatabaseSelection) => void
  setStartupState: (state: StartupState) => void
  startBackend: (password: string) => void
  waitForBackend: () => void
};

export type StartupStoreState = {
  authState: AuthState | null
  /** The SHA-256 fingerprint of the backend's certificate as hex bytes separated by colons. Null while it is unknown. */
  certificateFingerprint: string | null
  databasePath: string | null
  // null means no bridge (`ng serve` in a browser)
  mode: StartupMode | null
  phase: StartupPhase
  startFailed: boolean
};

export const initialState: StartupStoreState = {
  authState: null,
  certificateFingerprint: null,
  databasePath: null,
  mode: null,
  phase: 'booting',
  startFailed: false
} as const;

export type ReadableStartupStore = ReadableSignalStore<StartupStoreState, StartupComputed, StartupMethods>;

export const StartupStore = signalStore(
  {providedIn: 'root'},
  withState(initialState),
  withComputed((): StartupComputed => ({})),
  withMethods((signalStore: WritableSignalStore<StartupStoreState, StartupComputed>,
               bridge: StartupBridgeService = inject(StartupBridgeService),
               router: Router = inject(Router),
               globalStore: Store<AppState> = inject(Store),
               adminApi: AdminApi = inject(AdminApi),
               backendToken: BackendTokenService = inject(BackendTokenService)): StartupMethods => {
    const startBackendMethod: RxMethod<string> = startBackend(signalStore, bridge, router, globalStore, backendToken);
    const waitForBackendMethod: RxMethod<void> = waitForBackend(globalStore, adminApi);
    return {
      enterConfigure: (): void => enterConfigure(signalStore, router),
      enterUnlock: (): void => enterUnlock(signalStore, router),
      selectDatabase: (selection: DatabaseSelection): void => selectDatabase(signalStore, selection),
      setStartupState: (state: StartupState): void => setStartupState(signalStore, state),
      startBackend: startBackendMethod,
      waitForBackend: (): void => {
        waitForBackendMethod();
      }
    };
  })
);
