import {beforeEach, describe, expect, it} from '@jest/globals';
import {signal, Signal, WritableSignal} from '@angular/core';
import {PositionReturns} from '../../../../gen/api/portfolio-returns';
import {positionReturnsFactory} from '../../../../testing/position-returns.factory';
import {returnRelative} from './return-relative';
import {MonetaryRatio} from '../../../../common/types/monetary-ratio';

describe('returnRelative', (): void => {
  let returns: WritableSignal<PositionReturns | null>;

  beforeEach((): void => {
    returns = signal<PositionReturns | null>(positionReturnsFactory());
  });

  function result(): Signal<MonetaryRatio | null> {
    return returnRelative({returns});
  }

  it('is the loaded response\'s own ratio', (): void => {
    expect(result()()).toBe(0.2411);
  });

  it('is \'infinity\' when the response has no returnRelative and a zero costBasis', (): void => {
    returns.set(positionReturnsFactory({
      returnRelative: undefined,
      costBasis: 0
    }));

    expect(result()()).toBe('infinity');
  });

  it('is \'none\' when the response has no returnRelative and a negative costBasis', (): void => {
    returns.set(positionReturnsFactory({
      returnRelative: undefined,
      costBasis: -10
    }));

    expect(result()()).toBe('none');
  });

  it('is null when no response is loaded', (): void => {
    returns.set(null);

    expect(result()()).toBeNull();
  });
});
