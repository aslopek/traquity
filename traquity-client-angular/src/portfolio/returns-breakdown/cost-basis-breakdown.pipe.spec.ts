import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {TqCurrencyPipe} from '../../common/pipe/tq-currency.pipe';
import {PositionReturns} from '../../gen/api/portfolio-returns';
import {positionReturnsFactory} from '../../testing/position-returns.factory';
import {CostBasisBreakdownPipe} from './cost-basis-breakdown.pipe';

type Transform = (value: number, currencyCode: string) => string;

describe('CostBasisBreakdownPipe', (): void => {
  let returns: PositionReturns;
  let transformMock: jest.Mock<Transform>;
  let pipe: CostBasisBreakdownPipe;

  beforeEach((): void => {
    returns = positionReturnsFactory();
    transformMock = jest.fn((value: number, currencyCode: string): string => `${value} ${currencyCode}`);
    pipe = new CostBasisBreakdownPipe({transform: transformMock} as unknown as TqCurrencyPipe);
  });

  it('flips the three signed lines positive, in the response\'s currency', (): void => {
    const expected: string = `Buys ${-returns.buysGross} ${returns.currency}`
      + ` + Taxes ${-returns.taxes} ${returns.currency} + Fees ${-returns.fees} ${returns.currency}`;

    expect(pipe.transform(returns)).toBe(expected);
    expect(transformMock.mock.calls).toEqual([
      [-returns.buysGross, returns.currency],
      [-returns.taxes, returns.currency],
      [-returns.fees, returns.currency]
    ]);
  });
});
