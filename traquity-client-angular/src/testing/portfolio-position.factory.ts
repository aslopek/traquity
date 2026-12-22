import {PortfolioPosition} from '../gen/api/portfolio-position';

export function portfolioPositionFactory(overrides?: Partial<PortfolioPosition>): PortfolioPosition {
  return {
    securityIds: [1],
    displayName: 'Apple Inc.',
    count: 10,
    purchaseValueAbsolute: 1000,
    purchaseValueRelative: 10,
    currentSizeAbsolute: 1200,
    currentSizeRelative: 12,
    performanceAbsolute: 200,
    performanceRelative: 20,
    ...overrides
  };
}
