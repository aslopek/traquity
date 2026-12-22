import {Income} from '../gen/api/portfolio-returns';

export function incomeFactory(overrides?: Partial<Income>): Income {
  return {
    securityIds: [1],
    transactions: [],
    valueAbsoluteGross: 120,
    valueAbsoluteNet: 100,
    ...overrides
  };
}
