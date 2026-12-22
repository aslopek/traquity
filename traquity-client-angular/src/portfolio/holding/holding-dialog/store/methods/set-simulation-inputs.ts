import {patchState} from '@ngrx/signals';
import {WritableSignalStore} from '../../../../../common/types/signal-store.type';
import {HoldingDialogState, SellSimulationInputs} from '../holding-dialog.store';

export function setSimulationInputs(signalStore: WritableSignalStore<HoldingDialogState>,
                                    simulationInputs: SellSimulationInputs | null): void {
  patchState(signalStore, {simulationInputs});
}
