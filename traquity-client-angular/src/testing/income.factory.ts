import {Income} from '../gen/api/portfolio-returns';

export function incomeFactory(overrides?: Partial<Income>): Income {
  return {
    securityIds: [1],
    transactions: [],
    absoluteValueGross: 120,
    absoluteValueNet: 100,
    ...overrides
  };
}
