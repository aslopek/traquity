import {beforeEach, describe, expect, it} from '@jest/globals';
import {signal, Signal, WritableSignal} from '@angular/core';
import {Lot} from '../../../../../gen/api/portfolio-position';
import {lotFactory} from '../../../../../testing/lot.factory';
import {currentPricePerShare} from './current-price-per-share';

describe('currentPricePerShare', (): void => {
  let lots: WritableSignal<Lot[]>;
  let lot1: Lot;
  let lot2: Lot;

  beforeEach((): void => {
    lot1 = lotFactory({date: '2024-01-15', holdingPeriodInDays: 365, quantity: 20, marketValueAbsolute: 250});
    lot2 = lotFactory({date: '2024-07-15', holdingPeriodInDays: 183, quantity: 25, marketValueAbsolute: 300});
    lots = signal<Lot[]>([lot1, lot2]);
  });

  function result(): Signal<number | null> {
    return currentPricePerShare({lots});
  }

  it('is the combined market value divided by the combined quantity', (): void => {
    expect(result()()).toBe((lot1.marketValueAbsolute + lot2.marketValueAbsolute) / (lot1.quantity + lot2.quantity));
  });

  it('is null while no lot is loaded', (): void => {
    lots.set([]);

    expect(result()()).toBeNull();
  });

  it('is null while every lot\'s quantity is 0', (): void => {
    lots.set([lotFactory({quantity: 0})]);

    expect(result()()).toBeNull();
  });
});
