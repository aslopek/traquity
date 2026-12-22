import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {PortfolioReturnsComputed, PortfolioReturnsState} from '../portfolio-returns.store';
import {DateRange} from '../../../../common/types/date-range';
import {patchState} from '@ngrx/signals';

export function setDateRange(signalStore: WritableSignalStore<PortfolioReturnsState, PortfolioReturnsComputed>, dateRange: DateRange): void {
  const currentShowInvestedCapital: boolean = signalStore.showInvestedCapital();
  let newShowInvestedCapital: boolean;
  if (dateRange === 'max') {
    newShowInvestedCapital = true;
  } else {
    if (signalStore.dateRange() === 'max') {
      newShowInvestedCapital = false;
    } else {
      newShowInvestedCapital = currentShowInvestedCapital;
    }
  }

  patchState(signalStore, {
    dateRange,
    showInvestedCapital: newShowInvestedCapital
  });
}
