import {inject} from '@angular/core';
import {MAT_DIALOG_DATA} from '@angular/material/dialog';
import {signalStore, withHooks, withMethods, withState} from '@ngrx/signals';
import {RxMethod} from '@ngrx/signals/rxjs-interop';
import {Store} from '@ngrx/store';
import {ReadableSignalStore, WritableSignalStore} from '../../../common/types/signal-store.type';
import {Access, Area, RegistrationRequestRead} from '../../../gen/api/third-party-access';
import {AppState} from '../../../store/app.state';
import {enableAccept} from './effects/enable-accept';
import {acceptRegistrationRequest} from './methods/accept-registration-request';
import {rejectRegistrationRequest} from './methods/reject-registration-request';
import {setPermission} from './methods/set-permission';

export type RegistrationPromptState = {
  accessByArea: Partial<Record<Area, Access>>
  acceptEnabled: boolean
};

export type RegistrationPromptMethods = {
  acceptRegistrationRequest: () => void
  rejectRegistrationRequest: () => void
  setPermission: (area: Area, access: Access | null) => void
};

export type ReadableRegistrationPromptStore = ReadableSignalStore<RegistrationPromptState, {}, RegistrationPromptMethods>;

export const initialState: RegistrationPromptState = {
  accessByArea: {},
  acceptEnabled: false
} as const;

export const registrationPromptStore = signalStore(
  withState(initialState),
  withMethods((signalStore: WritableSignalStore<RegistrationPromptState>): RegistrationPromptMethods => {
    const globalStore: Store<AppState> = inject(Store);
    const {id}: RegistrationRequestRead = inject<RegistrationRequestRead>(MAT_DIALOG_DATA);
    return {
      acceptRegistrationRequest: (): void => acceptRegistrationRequest(signalStore, globalStore, id),
      rejectRegistrationRequest: (): void => rejectRegistrationRequest(globalStore, id),
      setPermission: (area: Area, access: Access | null): void => setPermission(signalStore, area, access)
    };
  }),
  withHooks({
    onInit: (signalStore: WritableSignalStore<RegistrationPromptState>): void => {
      const enableAcceptMethod: RxMethod<void> = enableAccept(signalStore);
      enableAcceptMethod();
    }
  })
);
