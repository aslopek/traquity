import {UpdateSecurityState} from '../update-security.store';
import {ReadableSignalStore} from '../../../../common/types/signal-store.type';

export function detailsValid(signalStore: ReadableSignalStore<UpdateSecurityState>): boolean {
  return signalStore.details() !== null;
}
