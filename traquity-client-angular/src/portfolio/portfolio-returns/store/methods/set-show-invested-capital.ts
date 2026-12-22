import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {PortfolioReturnsComputed, PortfolioReturnsState} from '../portfolio-returns.store';
import {patchState} from '@ngrx/signals';

export function setShowInvestedCapital(signalStore: WritableSignalStore<PortfolioReturnsState, PortfolioReturnsComputed>, showInvestedCapital: boolean): void {
  patchState(signalStore, {showInvestedCapital});
}
