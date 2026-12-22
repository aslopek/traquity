import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {PortfolioReturnsComputed, PortfolioReturnsState} from '../portfolio-returns.store';
import {patchState} from '@ngrx/signals';

export function setAddCashToAbsoluteValue(signalStore: WritableSignalStore<PortfolioReturnsState, PortfolioReturnsComputed>, addCashToAbsoluteValue: boolean): void {
  patchState(signalStore, {addCashToAbsoluteValue});
}
