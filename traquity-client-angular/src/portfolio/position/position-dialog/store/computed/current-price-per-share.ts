import {computed, Signal} from '@angular/core';
import {ReadableSignalStore} from '../../../../../common/types/signal-store.type';
import {PositionDialogState} from '../position-dialog.store';
import {Lot} from '../../../../../gen/api/portfolio-position';

export type CurrentPricePerShareSlice = Pick<PositionDialogState, 'lots'>;

/**
 * @param signalStore the store holding the loaded lots
 * @returns the combined market value of all lots divided by their combined quantity, and `null` while no lot is loaded or their combined
 *          quantity is `0`
 */
export function currentPricePerShare(signalStore: ReadableSignalStore<CurrentPricePerShareSlice>): Signal<number | null> {
  return computed((): number | null => {
    const lots: Lot[] = signalStore.lots();
    const totalQuantity: number = lots.reduce((sum: number, lot: Lot): number => sum + lot.quantity, 0);
    if (lots.length === 0 || totalQuantity === 0) {
      return null;
    }
    const totalMarketValue: number = lots.reduce((sum: number, lot: Lot): number => sum + lot.marketValueAbsolute, 0);
    return totalMarketValue / totalQuantity;
  });
}
