import {beforeEach, describe, expect, it} from '@jest/globals';
import {signal, Signal, WritableSignal} from '@angular/core';
import {Lot} from '../../../../../gen/api/portfolio-position';
import {lotFactory} from '../../../../../testing/lot.factory';
import {sharesHeld} from './shares-held';

describe('sharesHeld', (): void => {
  let lots: WritableSignal<Lot[]>;

  beforeEach((): void => {
    lots = signal<Lot[]>([
      lotFactory({quantity: 20}),
      lotFactory({quantity: 25})
    ]);
  });

  function result(): Signal<number> {
    return sharesHeld({lots});
  }

  it('sums the quantity of every loaded lot', (): void => {
    expect(result()()).toBe(45);
  });

  it('is 0 while no lot is loaded', (): void => {
    lots.set([]);

    expect(result()()).toBe(0);
  });

  it('sums fractional quantities to the decimal total the lots state', (): void => {
    lots.set([lotFactory({quantity: 0.7}), lotFactory({quantity: 0.1})]);

    expect(result()()).toBe(0.8);
  });
});
