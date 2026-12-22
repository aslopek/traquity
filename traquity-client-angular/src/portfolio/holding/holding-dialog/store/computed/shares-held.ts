import {computed, Signal} from '@angular/core';
import {ReadableSignalStore} from '../../../../../common/types/signal-store.type';
import {HoldingDialogState} from '../holding-dialog.store';
import {Lot} from '../../../../../gen/api/portfolio-holding';
import {roundQuantity} from '../quantity/round-quantity';

export type SharesHeldSlice = Pick<HoldingDialogState, 'lots'>;

/**
 * The sum of every loaded lot's quantity, rounded to the precision a quantity is exact to, so a holding of
 * fractional lots reads as the decimal total those lots state.
 *
 * @param signalStore the store holding the loaded `lots`
 * @returns the rounded total quantity, `0` while no lot is loaded
 */
export function sharesHeld(signalStore: ReadableSignalStore<SharesHeldSlice>): Signal<number> {
  return computed((): number =>
    roundQuantity(signalStore.lots().reduce((sum: number, lot: Lot): number => sum + lot.quantity, 0)));
}
