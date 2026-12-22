import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {PortfolioReturnsComputed, PortfolioReturnsState} from '../portfolio-returns.store';
import {patchState} from '@ngrx/signals';

export function setAddCashToValueAbsolute(signalStore: WritableSignalStore<PortfolioReturnsState, PortfolioReturnsComputed>, addCashToValueAbsolute: boolean): void {
  patchState(signalStore, {addCashToValueAbsolute});
}
