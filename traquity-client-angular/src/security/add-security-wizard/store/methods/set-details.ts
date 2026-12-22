import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {AddSecurityWizardState} from '../add-security-wizard.store';
import {SecurityCreate} from '../../../../gen/api/security';
import {patchState} from '@ngrx/signals';

export function setDetails(signalStore: WritableSignalStore<AddSecurityWizardState>, details: SecurityCreate | null): void {
  if (details === null) {
    patchState(signalStore, {details});
    return;
  }
  if (details.wkn != null && details.wkn.length === 0) {
    delete details.wkn;
  }
  if (details.sector != null && details.sector.length === 0) {
    delete details.sector;
  }
  patchState(signalStore, {details});
}
