import {computed, Signal} from '@angular/core';
import {ReadableSignalStore} from '../../../../common/types/signal-store.type';
import {PositionReturns} from '../../../../gen/api/portfolio-returns';
import {ReturnsBreakdownState} from '../returns-breakdown.store';
import {MonetaryRatio} from '../../../../common/types/monetary-ratio';

export type ReturnRelativeSlice = Pick<ReturnsBreakdownState, 'returns'>;

export function returnRelative(signalStore: ReadableSignalStore<ReturnRelativeSlice>): Signal<MonetaryRatio | null> {
  return computed((): MonetaryRatio | null => {
    const returns: PositionReturns | null = signalStore.returns();
    if (returns === null) {
      return null;
    }
    return returns.returnRelative ?? (returns.costBasis < 0 ? 'none' : 'infinity');
  });
}
