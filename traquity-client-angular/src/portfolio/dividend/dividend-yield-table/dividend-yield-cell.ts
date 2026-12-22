import {DividendYield} from '../../../gen/api/portfolio-dividend';

export type YieldColumn = 'currentYield' | 'yieldOnCost' | 'ttmCurrentYield' | 'ttmYieldOnCost';

export type YieldCell =
  | {kind: 'rate', value: number}
  | {kind: 'unbounded'}
  | {kind: 'empty'};

type Side = 'Gross' | 'Net';

const NUMERATOR: Record<YieldColumn, 'estimatedPayment' | 'ttmIncome'> = {
  currentYield: 'estimatedPayment',
  yieldOnCost: 'estimatedPayment',
  ttmCurrentYield: 'ttmIncome',
  ttmYieldOnCost: 'ttmIncome'
};

/**
 * Determines what a yield column shows for a dividend yield: a reported rate, an unbounded yield or an empty cell. An absent yield is
 * unbounded if its numerator is above zero, otherwise empty.
 *
 * @param dividendYield the dividend yield to display
 * @param column the yield column to display
 * @param useGrossValues whether the gross or the net yield and numerator are displayed
 * @returns the reported rate, including `0`, `unbounded` for an absent yield over a positive numerator, `empty` otherwise
 */
export function dividendYieldCell(dividendYield: DividendYield, column: YieldColumn, useGrossValues: boolean): YieldCell {
  const side: Side = useGrossValues ? 'Gross' : 'Net';
  const yieldValue: number | undefined = dividendYield[`${column}${side}`];
  if (yieldValue != null) {
    return {
      kind: 'rate',
      value: yieldValue
    };
  }

  const numerator: number | undefined = dividendYield[`${NUMERATOR[column]}${side}`];
  return numerator != null && numerator > 0 ? {kind: 'unbounded'} : {kind: 'empty'};
}
