import {beforeEach, describe, expect, it} from '@jest/globals';
import {DividendYield} from '../../../gen/api/depot-dividend';
import {dividendYieldFactory} from '../../../testing/dividend-yield.factory';
import {dividendYieldSortValue} from './dividend-yield-sort-value';

describe('dividendYieldSortValue', (): void => {
  let dividendYield: DividendYield;

  beforeEach((): void => {
    dividendYield = dividendYieldFactory();
  });

  it('returns a present yield', (): void => {
    expect(dividendYieldSortValue(dividendYield, 'currentYieldGross')).toBe(dividendYield.currentYieldGross);
  });

  it.each([
    'currentYieldGross',
    'currentYieldNet',
    'yieldOnCostGross',
    'yieldOnCostNet'
  ] satisfies (keyof DividendYield)[])('returns infinity for an absent %s', (property): void => {
      dividendYield = dividendYieldFactory({
        [property]: undefined
      });

      expect(dividendYieldSortValue(dividendYield, property)).toBe(Number.POSITIVE_INFINITY);
    }
  );

  it.each([
    'currentYieldGross',
    'currentYieldNet',
    'yieldOnCostGross',
    'yieldOnCostNet'
  ] satisfies (keyof DividendYield)[])('returns zero for %s without a payment rhythm', (property): void => {
      dividendYield = dividendYieldFactory({
        regularDividendPaymentsPerYear: undefined,
        [property]: undefined
      });

      expect(dividendYieldSortValue(dividendYield, property)).toBe(0);
    }
  );

  it.each([
    'regularDividendPaymentsPerYear',
    'estimatedPaymentGross',
    'estimatedPaymentNet'
  ] satisfies (keyof DividendYield)[])('returns zero for an absent %s', (property): void => {
      dividendYield = dividendYieldFactory({
        [property]: undefined
      });

      expect(dividendYieldSortValue(dividendYield, property)).toBe(0);
    }
  );

  it('returns a zero yield as zero', (): void => {
    dividendYield = dividendYieldFactory({yieldOnCostNet: 0});

    expect(dividendYieldSortValue(dividendYield, 'yieldOnCostNet')).toBe(0);
  });

  it.each([
    ['regularDividendPaymentsPerYear', 12],
    ['estimatedPaymentGross', 12],
    ['estimatedPaymentNet', 9]
  ] satisfies ([keyof DividendYield, number])[])('returns a present %s', (property, expected): void => {
      expect(dividendYieldSortValue(dividendYield, property)).toBe(expected);
    }
  );

  it.each([
    'displayName',
    'securityIds',
    'securityGroupId',
    'ttmIncomeNet',
    'name'
  ])('throws for %s, which is neither a yield nor an estimate', (property): void => {
      expect((): number => dividendYieldSortValue(dividendYield, property))
        .toThrow(new Error(`Dividend yields cannot be sorted by ${property}`));
    }
  );
});
