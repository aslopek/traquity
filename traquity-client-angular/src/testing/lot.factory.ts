import {Lot} from '../gen/api/portfolio-position';

export function lotFactory(overrides?: Partial<Lot>): Lot {
  return {
    portfolioId: 1,
    securityId: 1,
    currency: 'EUR',
    date: '2024-01-15',
    time: '10:00:00',
    holdingPeriodInDays: 365,
    count: 20,
    purchaseValueAbsolute: 200,
    fee: 6,
    tax: 0,
    marketValueAbsolute: 250,
    performanceAbsolute: 50,
    performanceRelative: 0.25,
    cagr: 0.25,
    ...overrides
  };
}
