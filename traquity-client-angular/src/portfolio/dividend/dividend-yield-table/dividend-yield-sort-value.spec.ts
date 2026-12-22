import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {DividendYield} from '../../../gen/api/portfolio-dividend';
import {dividendYieldFactory} from '../../../testing/dividend-yield.factory';
import {dividendYieldCell, YieldColumn} from './dividend-yield-cell';
import {dividendYieldSortValue} from './dividend-yield-sort-value';

jest.mock('./dividend-yield-cell', () => ({
  dividendYieldCell: jest.fn()
}));

describe('dividendYieldSortValue', (): void => {
  const yieldColumns: YieldColumn[] = ['currentYield', 'yieldOnCost', 'ttmCurrentYield', 'ttmYieldOnCost'];
  let dividendYield: DividendYield;
  let dividendYieldCellMock: jest.Mock<typeof dividendYieldCell>;

  beforeEach((): void => {
    dividendYield = dividendYieldFactory();
    dividendYieldCellMock = dividendYieldCell as jest.Mock<typeof dividendYieldCell>;
    dividendYieldCellMock.mockReset();
  });

  it.each(yieldColumns)('returns the rate of a reported %s', (column: YieldColumn): void => {
    dividendYieldCellMock.mockReturnValue({
      kind: 'rate',
      value: 0.07
    });

    expect(dividendYieldSortValue(dividendYield, column, true)).toBe(0.07);
  });

  it.each(yieldColumns)('returns infinity for an unbounded %s', (column: YieldColumn): void => {
    dividendYieldCellMock.mockReturnValue({kind: 'unbounded'});

    expect(dividendYieldSortValue(dividendYield, column, true)).toBe(Number.POSITIVE_INFINITY);
  });

  it.each(yieldColumns)('returns zero for an empty %s', (column: YieldColumn): void => {
    dividendYieldCellMock.mockReturnValue({kind: 'empty'});

    expect(dividendYieldSortValue(dividendYield, column, true)).toBe(0);
  });

  it.each(yieldColumns)('reads the cell of %s on the side that is shown', (column: YieldColumn): void => {
    dividendYieldCellMock.mockReturnValue({kind: 'empty'});

    dividendYieldSortValue(dividendYield, column, false);

    expect(dividendYieldCellMock).toHaveBeenCalledTimes(1);
    expect(dividendYieldCellMock).toHaveBeenCalledWith(dividendYield, column, false);
  });

  it('returns the payments per year', (): void => {
    expect(dividendYieldSortValue(dividendYield, 'regularDividendPaymentsPerYear', true)).toBe(12);
    expect(dividendYieldCellMock).not.toHaveBeenCalled();
  });

  it('returns zero for absent payments per year', (): void => {
    dividendYield = dividendYieldFactory({regularDividendPaymentsPerYear: undefined});

    expect(dividendYieldSortValue(dividendYield, 'regularDividendPaymentsPerYear', true)).toBe(0);
  });

  it.each([
    [true, 12],
    [false, 9]
  ] satisfies [boolean, number][])('returns the estimated payment for useGrossValues %s', (useGrossValues: boolean, expected: number): void => {
    expect(dividendYieldSortValue(dividendYield, 'estimatedPayment', useGrossValues)).toBe(expected);
    expect(dividendYieldCellMock).not.toHaveBeenCalled();
  });

  it.each([
    true,
    false
  ] satisfies boolean[])('returns zero for an absent estimated payment for useGrossValues %s', (useGrossValues: boolean): void => {
    dividendYield = dividendYieldFactory({
      estimatedPaymentGross: undefined,
      estimatedPaymentNet: undefined
    });

    expect(dividendYieldSortValue(dividendYield, 'estimatedPayment', useGrossValues)).toBe(0);
  });

  it.each([
    [true, 14],
    [false, 10]
  ] satisfies [boolean, number][])('returns the trailing income for useGrossValues %s', (useGrossValues: boolean, expected: number): void => {
    expect(dividendYieldSortValue(dividendYield, 'ttmIncome', useGrossValues)).toBe(expected);
    expect(dividendYieldCellMock).not.toHaveBeenCalled();
  });

  it.each([
    'displayName',
    'securityIds',
    'securityGroupId',
    'currentYieldGross',
    'estimatedPaymentGross',
    'ttmIncomeNet',
    'name'
  ])('throws for %s, which is not a sortable column', (column: string): void => {
    expect((): number => dividendYieldSortValue(dividendYield, column, true))
      .toThrow(new Error(`Dividend yields cannot be sorted by ${column}`));
  });
});
