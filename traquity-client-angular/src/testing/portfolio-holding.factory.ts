import {PortfolioHolding} from '../gen/api/portfolio-holding';

export function portfolioHoldingFactory(overrides?: Partial<PortfolioHolding>): PortfolioHolding {
  return {
    securityIds: [1],
    displayName: 'Apple Inc.',
    quantity: 10,
    purchaseValueAbsolute: 1000,
    purchaseValueRelative: 10,
    marketValueAbsolute: 1200,
    marketValueRelative: 12,
    returnAbsolute: 200,
    returnRelative: 20,
    ...overrides
  };
}
