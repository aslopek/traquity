import {DividendYield} from '../../../gen/api/depot-dividend';

const YIELD_PROPERTIES: readonly string[] = [
  'currentYieldGross',
  'currentYieldNet',
  'yieldOnCostGross',
  'yieldOnCostNet'
] as const satisfies YieldProperty[];

const ESTIMATE_PROPERTIES: readonly string[] = [
  'regularDividendPaymentsPerYear',
  'estimatedPaymentGross',
  'estimatedPaymentNet'
] as const satisfies EstimateProperty[];

type YieldProperty = 'currentYieldGross' | 'currentYieldNet' | 'yieldOnCostGross' | 'yieldOnCostNet';

type EstimateProperty = 'regularDividendPaymentsPerYear' | 'estimatedPaymentGross' | 'estimatedPaymentNet';

function isYieldProperty(property: string): property is YieldProperty {
  return YIELD_PROPERTIES.includes(property);
}

function isEstimateProperty(property: string): property is EstimateProperty {
  return ESTIMATE_PROPERTIES.includes(property);
}

/**
 * Returns the number a dividend yield sorts by. A yield without `regularDividendPaymentsPerYear` sorts as zero. A yield absent or null
 * despite `regularDividendPaymentsPerYear` is infinite and sorts above every finite one. An absent estimate sorts as zero.
 *
 * @param dividendYield the dividend yield to sort
 * @param property the name of the yield or estimate to sort by
 * @returns the property's value, `Infinity` for an absent or null yield with `regularDividendPaymentsPerYear`, or `0` for an absent
 * estimate or a yield without `regularDividendPaymentsPerYear`
 * @throws Error if `property` names neither a yield nor an estimate
 */
export function dividendYieldSortValue(dividendYield: DividendYield, property: string): number {
  if (isYieldProperty(property)) {
    if (dividendYield.regularDividendPaymentsPerYear == null) {
      return 0;
    }
    return dividendYield[property] ?? Number.POSITIVE_INFINITY;
  }

  if (isEstimateProperty(property)) {
    return dividendYield[property] ?? 0;
  }

  throw new Error(`Dividend yields cannot be sorted by ${property}`);
}
