import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {PositionGroupTextPipe} from './position-group-text.pipe';
import {TqCurrencyPipe} from '../../common/pipe/tq-currency.pipe';
import {TqPercentPipe} from '../../common/pipe/tq-percent.pipe';
import {PositionGroup} from '../../store/portfolio/position-grouping/position-group.type';

describe('PositionGroupTextPipe', (): void => {
  let group: PositionGroup;
  let tqCurrencyPipe: TqCurrencyPipe;
  let tqPercentPipe: TqPercentPipe;
  let pipe: PositionGroupTextPipe;

  beforeEach((): void => {
    group = {
      name: 'Technology',
      positions: [],
      purchaseValueAbsolute: 5000,
      purchaseValueRelative: 4000,
      marketValueAbsolute: 6000,
      marketValueRelative: 5604
    };

    tqCurrencyPipe = {
      transform: jest.fn((_value: string | number, _currencyCode: string): string => '$6,000.00')
    } as unknown as TqCurrencyPipe;
    tqPercentPipe = {
      transform: jest.fn((_value: string | number): string => '56.04%')
    } as unknown as TqPercentPipe;

    pipe = new PositionGroupTextPipe(tqCurrencyPipe, tqPercentPipe);
  });

  it.each([true, false] satisfies boolean[])
  ('returns the name and the relative value when includeAbsolute is false and hideAbsoluteValues is %s',
    (hideAbsoluteValues: boolean): void => {
      expect(pipe.transform(group, false, hideAbsoluteValues, false, 'USD')).toBe('Technology · 56.04%');
    });

  it('appends the absolute value when includeAbsolute is true and absolute values are not hidden', (): void => {
    expect(pipe.transform(group, false, false, true, 'USD')).toBe('Technology · 56.04% · $6,000.00');
  });

  it('omits the absolute value when hideAbsoluteValues is true, even though includeAbsolute is true', (): void => {
    expect(pipe.transform(group, false, true, true, 'USD')).toBe('Technology · 56.04%');
  });

  it('reads the purchase value basis when usePurchaseValues is true', (): void => {
    pipe.transform(group, true, false, true, 'USD');
    expect(tqPercentPipe.transform).toHaveBeenCalledTimes(1);
    expect(tqPercentPipe.transform).toHaveBeenCalledWith(group.purchaseValueRelative);
    expect(tqCurrencyPipe.transform).toHaveBeenCalledTimes(1);
    expect(tqCurrencyPipe.transform).toHaveBeenCalledWith(group.purchaseValueAbsolute, 'USD');
  });

  it('reads the market-value basis when usePurchaseValues is false', (): void => {
    pipe.transform(group, false, false, true, 'USD');
    expect(tqPercentPipe.transform).toHaveBeenCalledTimes(1);
    expect(tqPercentPipe.transform).toHaveBeenCalledWith(group.marketValueRelative);
    expect(tqCurrencyPipe.transform).toHaveBeenCalledTimes(1);
    expect(tqCurrencyPipe.transform).toHaveBeenCalledWith(group.marketValueAbsolute, 'USD');
  });
});
