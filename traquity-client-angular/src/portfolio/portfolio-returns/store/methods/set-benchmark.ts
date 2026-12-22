import {patchState} from '@ngrx/signals';
import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {PortfolioReturnsState} from '../portfolio-returns.store';
import {Benchmark} from '../benchmark/benchmark.type';

export function setBenchmark(signalStore: WritableSignalStore<PortfolioReturnsState>, benchmark: Benchmark | null): void {
  patchState(signalStore, {benchmark});
}
