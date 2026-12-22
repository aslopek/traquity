import {DividendYield} from '../../../gen/api/portfolio-dividend';
import {dividendYieldCell, YieldCell} from './dividend-yield-cell';

function yieldCellSortValue(cell: YieldCell): number {
  switch (cell.kind) {
    case 'rate':
      return cell.value;
    case 'unbounded':
      return Number.POSITIVE_INFINITY;
    case 'empty':
      return 0;
  }
}

/**
 * Returns the number a dividend yield sorts by in a column. An empty yield cell sorts as `0` and an unbounded one as `Infinity`. An
 * absent estimate sorts as `0`.
 *
 * @param dividendYield the dividend yield to sort
 * @param column the name of the column to sort by
 * @param useGrossValues whether the gross or the net values are read
 * @returns the number the column shows for the dividend yield
 * @throws Error if `column` is not a sortable column
 */
export function dividendYieldSortValue(dividendYield: DividendYield, column: string, useGrossValues: boolean): number {
  switch (column) {
    case 'currentYield':
    case 'yieldOnCost':
    case 'ttmCurrentYield':
    case 'ttmYieldOnCost':
      return yieldCellSortValue(dividendYieldCell(dividendYield, column, useGrossValues));
    case 'regularDividendPaymentsPerYear':
      return dividendYield.regularDividendPaymentsPerYear ?? 0;
    case 'estimatedPayment':
      return (useGrossValues ? dividendYield.estimatedPaymentGross : dividendYield.estimatedPaymentNet) ?? 0;
    case 'ttmIncome':
      return useGrossValues ? dividendYield.ttmIncomeGross : dividendYield.ttmIncomeNet;
    default:
      throw new Error(`Dividend yields cannot be sorted by ${column}`);
  }
}
