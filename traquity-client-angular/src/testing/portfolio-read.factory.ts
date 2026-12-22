import {PortfolioRead} from '../gen/api/portfolio';

export function portfolioReadFactory(overrides?: Partial<PortfolioRead>): PortfolioRead {
  return {
    name: 'Portfolio',
    currency: 'EUR',
    version: 0,
    id: 1,
    _links: {},
    ...overrides
  };
}
