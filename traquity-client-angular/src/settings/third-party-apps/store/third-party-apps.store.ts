import {inject} from '@angular/core';
import {signalStore, withHooks, withState} from '@ngrx/signals';
import {RxMethod} from '@ngrx/signals/rxjs-interop';
import {Store} from '@ngrx/store';
import {ReadableSignalStore, WritableSignalStore} from '../../../common/types/signal-store.type';
import {AppState} from '../../../store/app.state';
import {getRegistrationWindowClosesAt} from '../../../store/third-party-access/third-party-access.selector';
import {countDown} from './effects/count-down';

export type ThirdPartyAppsState = {
  /** How long new apps can still register. {@code null} while the registration window is closed. */
  remainingSeconds: number | null
};

export type ReadableThirdPartyAppsStore = ReadableSignalStore<ThirdPartyAppsState>;

export const initialState: ThirdPartyAppsState = {
  remainingSeconds: null
} as const;

export const thirdPartyAppsStore = signalStore(
  withState(initialState),
  withHooks({
    onInit: (signalStore: WritableSignalStore<ThirdPartyAppsState>): void => {
      const globalStore: Store<AppState> = inject(Store);
      const countDownMethod: RxMethod<string | null> = countDown(signalStore);
      countDownMethod(globalStore.select(getRegistrationWindowClosesAt));
    }
  })
);
