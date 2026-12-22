import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {SecurityCreate} from '../../../../gen/api/security';
import {patchState} from '@ngrx/signals';
import {UpdateSecurityState} from '../update-security.store';

export function setDetails(signalStore: WritableSignalStore<UpdateSecurityState>, details: SecurityCreate | null): void {
  if (details === null) {
    patchState(signalStore, {
      details,
      detailsTouched: true
    });
    return;
  }
  if (details.wkn != null && details.wkn.length === 0) {
    delete details.wkn;
  }
  if (details.sector != null && details.sector.length === 0) {
    delete details.sector;
  }

  patchState(signalStore, {
    details,
    detailsTouched: true
  });
}
