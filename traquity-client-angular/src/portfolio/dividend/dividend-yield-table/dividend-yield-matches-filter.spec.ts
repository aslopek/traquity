import {beforeEach, describe, expect, it} from '@jest/globals';
import {DividendYield} from '../../../gen/api/portfolio-dividend';
import {dividendYieldFactory} from '../../../testing/dividend-yield.factory';
import {dividendYieldMatchesFilter} from './dividend-yield-matches-filter';

describe('dividendYieldMatchesFilter', (): void => {
  let dividendYield: DividendYield;

  beforeEach((): void => {
    dividendYield = dividendYieldFactory({
      displayName: 'Realty Income',
      regularDividendPaymentsPerYear: undefined,
      estimatedPaymentGross: undefined,
      estimatedPaymentNet: undefined,
      currentYieldGross: undefined,
      currentYieldNet: undefined,
      yieldOnCostGross: undefined,
      yieldOnCostNet: undefined
    });
  });

  it('matches part of the display name of a holding without a payment rhythm', (): void => {
    expect(dividendYieldMatchesFilter(dividendYield, 'realty')).toBe(true);
  });

  it('matches regardless of the letter case of the display name', (): void => {
    dividendYield = {
      ...dividendYield,
      displayName: 'REALTY INCOME'
    };

    expect(dividendYieldMatchesFilter(dividendYield, 'realty')).toBe(true);
  });

  it('does not match a text the display name does not contain', (): void => {
    expect(dividendYieldMatchesFilter(dividendYield, 'microsoft')).toBe(false);
  });
});
