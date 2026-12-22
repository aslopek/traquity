import {describe, expect, it} from '@jest/globals';
import {StockSplit} from '../../../gen/api/security';
import {stockSplitFactory} from '../../../testing/stock-split.factory';
import {splitAdjustedQuantity} from './split-adjusted-quantity';

describe('splitAdjustedQuantity', (): void => {
  const quantityOriginal: number = 10;
  const date: string = '2024-02-02';

  it('applies a single split with an exDate after the transaction\'s date', (): void => {
    const split: StockSplit = stockSplitFactory({exDate: '2024-05-20', quantityOld: 1, quantityNew: 4});

    expect(splitAdjustedQuantity(quantityOriginal, date, [split])).toBe(quantityOriginal * (split.quantityNew / split.quantityOld));
  });

  it('does not apply a split whose exDate is the transaction\'s own date', (): void => {
    const split: StockSplit = stockSplitFactory({exDate: date});

    expect(splitAdjustedQuantity(quantityOriginal, date, [split])).toBeUndefined();
  });

  it('does not apply a split whose exDate is before the transaction\'s date', (): void => {
    const split: StockSplit = stockSplitFactory({exDate: '2024-01-01'});

    expect(splitAdjustedQuantity(quantityOriginal, date, [split])).toBeUndefined();
  });

  it('multiplies the ratio of every applying split, ignoring the ones that don\'t apply', (): void => {
    const applying1: StockSplit = stockSplitFactory({exDate: '2024-05-20', quantityOld: 1, quantityNew: 4});
    const applying2: StockSplit = stockSplitFactory({exDate: '2025-01-10', quantityOld: 2, quantityNew: 3});
    const notApplying: StockSplit = stockSplitFactory({exDate: '2024-01-01', quantityOld: 1, quantityNew: 2});

    const result: number | undefined = splitAdjustedQuantity(quantityOriginal, date, [applying1, applying2, notApplying]);

    expect(result).toBe(quantityOriginal
      * (applying1.quantityNew / applying1.quantityOld)
      * (applying2.quantityNew / applying2.quantityOld));
  });

  it('returns undefined for an empty list of splits', (): void => {
    expect(splitAdjustedQuantity(quantityOriginal, date, [])).toBeUndefined();
  });

  it('reaches the same result regardless of the order the splits are given in', (): void => {
    const applying1: StockSplit = stockSplitFactory({exDate: '2024-05-20', quantityOld: 1, quantityNew: 4});
    const applying2: StockSplit = stockSplitFactory({exDate: '2025-01-10', quantityOld: 2, quantityNew: 3});

    const ascending: number | undefined = splitAdjustedQuantity(quantityOriginal, date, [applying1, applying2]);
    const descending: number | undefined = splitAdjustedQuantity(quantityOriginal, date, [applying2, applying1]);

    expect(descending).toBe(ascending);
  });
});
