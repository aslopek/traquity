import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {UpdateSecurityState} from '../update-security.store';
import {patchState} from '@ngrx/signals';

export function setRemoveExistingPrices(signalStore: WritableSignalStore<UpdateSecurityState>, removeExistingPrices: boolean): void {
  patchState(signalStore, {removeExistingPrices});
}
