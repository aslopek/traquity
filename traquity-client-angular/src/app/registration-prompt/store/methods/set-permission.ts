import {patchState} from '@ngrx/signals';
import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {Access, Area} from '../../../../gen/api/third-party-access';
import {RegistrationPromptState} from '../registration-prompt.store';

export function setPermission(signalStore: WritableSignalStore<RegistrationPromptState>, area: Area, access: Access | null): void {
  const accessByArea: Partial<Record<Area, Access>> = {...signalStore.accessByArea()};
  if (access == null) {
    delete accessByArea[area];
  } else {
    accessByArea[area] = access;
  }
  patchState(signalStore, {accessByArea});
}
