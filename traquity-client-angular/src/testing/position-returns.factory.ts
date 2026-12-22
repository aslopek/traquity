import {PositionReturns} from '../gen/api/portfolio-returns';

export function positionReturnsFactory(overrides?: Partial<PositionReturns>): PositionReturns {
  return {
    currency: 'EUR',
    buysGross: -2200,
    sellsGross: 1500,
    dividendsGross: 60,
    taxes: -155,
    fees: -30,
    netCashFlow: -825,
    marketValueAbsolute: 1400,
    costBasis: 2385,
    returnAbsolute: 575,
    returnRelative: 0.2411,
    ...overrides
  };
}
