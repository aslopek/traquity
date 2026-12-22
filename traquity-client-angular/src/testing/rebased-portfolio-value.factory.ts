import {RebasedPortfolioValue} from '../portfolio/portfolio-returns/store/computed/rebased-portfolio-value.type';

export function rebasedPortfolioValueFactory(overrides?: Partial<RebasedPortfolioValue>): RebasedPortfolioValue {
  return {
    date: '2026-01-01',
    investedCapital: 100,
    cashPosition: 0,
    absoluteValue: 100,
    growthAbsolute: 0,
    growthRelative: 0,
    ...overrides
  };
}
