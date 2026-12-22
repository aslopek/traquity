import {beforeEach, describe, expect, it} from '@jest/globals';
import {DividendYield} from '../../../gen/api/portfolio-dividend';
import {dividendYieldFactory} from '../../../testing/dividend-yield.factory';
import {dividendYieldCell, YieldCell, YieldColumn} from './dividend-yield-cell';

describe('dividendYieldCell', (): void => {
  const columns: YieldColumn[] = ['currentYield', 'yieldOnCost', 'ttmCurrentYield', 'ttmYieldOnCost'];
  let dividendYield: DividendYield;

  function cells(useGrossValues: boolean): YieldCell[] {
    return columns.map((column: YieldColumn): YieldCell => dividendYieldCell(dividendYield, column, useGrossValues));
  }

  beforeEach((): void => {
    dividendYield = dividendYieldFactory();
  });

  it('returns every reported gross yield as a rate', (): void => {
    expect(cells(true)).toEqual([
      {kind: 'rate', value: 0.06},
      {kind: 'rate', value: 0.08},
      {kind: 'rate', value: 0.07},
      {kind: 'rate', value: 0.09}
    ]);
  });

  it('returns every reported net yield as a rate', (): void => {
    expect(cells(false)).toEqual([
      {kind: 'rate', value: 0.045},
      {kind: 'rate', value: 0.06},
      {kind: 'rate', value: 0.052},
      {kind: 'rate', value: 0.068}
    ]);
  });

  it('returns a reported yield of zero as a rate of zero', (): void => {
    dividendYield = dividendYieldFactory({ttmYieldOnCostGross: 0});

    expect(cells(true)).toEqual([
      {kind: 'rate', value: 0.06},
      {kind: 'rate', value: 0.08},
      {kind: 'rate', value: 0.07},
      {kind: 'rate', value: 0}
    ]);
  });

  it('returns an absent trailing yield on cost over an income above zero as unbounded', (): void => {
    dividendYield = dividendYieldFactory({ttmYieldOnCostGross: undefined});

    expect(cells(true)).toEqual([
      {kind: 'rate', value: 0.06},
      {kind: 'rate', value: 0.08},
      {kind: 'rate', value: 0.07},
      {kind: 'unbounded'}
    ]);
  });

  it('returns an absent estimated yield on cost over an estimate above zero as unbounded', (): void => {
    dividendYield = dividendYieldFactory({yieldOnCostGross: undefined});

    expect(cells(true)).toEqual([
      {kind: 'rate', value: 0.06},
      {kind: 'unbounded'},
      {kind: 'rate', value: 0.07},
      {kind: 'rate', value: 0.09}
    ]);
  });

  it('returns an absent yield over a numerator of zero as empty', (): void => {
    dividendYield = dividendYieldFactory({
      ttmYieldOnCostGross: undefined,
      ttmIncomeGross: 0
    });

    expect(cells(true)).toEqual([
      {kind: 'rate', value: 0.06},
      {kind: 'rate', value: 0.08},
      {kind: 'rate', value: 0.07},
      {kind: 'empty'}
    ]);
  });

  it('returns an absent yield without a numerator as empty', (): void => {
    dividendYield = dividendYieldFactory({
      yieldOnCostGross: undefined,
      estimatedPaymentGross: undefined
    });

    expect(cells(true)).toEqual([
      {kind: 'rate', value: 0.06},
      {kind: 'empty'},
      {kind: 'rate', value: 0.07},
      {kind: 'rate', value: 0.09}
    ]);
  });

  it('takes the estimated numerator from the side that is requested', (): void => {
    dividendYield = dividendYieldFactory({
      yieldOnCostGross: undefined,
      yieldOnCostNet: undefined,
      estimatedPaymentGross: 0,
      estimatedPaymentNet: 9
    });

    expect(cells(true)[1]).toEqual({kind: 'empty'});
    expect(cells(false)[1]).toEqual({kind: 'unbounded'});
  });

  it('takes the trailing numerator from the side that is requested', (): void => {
    dividendYield = dividendYieldFactory({
      ttmYieldOnCostGross: undefined,
      ttmYieldOnCostNet: undefined,
      ttmIncomeGross: 0,
      ttmIncomeNet: 10
    });

    expect(cells(true)[3]).toEqual({kind: 'empty'});
    expect(cells(false)[3]).toEqual({kind: 'unbounded'});
  });

  describe('without a payment rhythm', (): void => {
    beforeEach((): void => {
      dividendYield = dividendYieldFactory({
        regularDividendPaymentsPerYear: undefined,
        estimatedPaymentGross: undefined,
        estimatedPaymentNet: undefined,
        currentYieldGross: undefined,
        currentYieldNet: undefined,
        yieldOnCostGross: undefined,
        yieldOnCostNet: undefined
      });
    });

    it('returns the estimated yields as empty and the trailing yields as rates', (): void => {
      expect(cells(true)).toEqual([
        {kind: 'empty'},
        {kind: 'empty'},
        {kind: 'rate', value: 0.07},
        {kind: 'rate', value: 0.09}
      ]);
    });

    it('returns the estimated yield on cost as empty and an absent trailing one as unbounded', (): void => {
      dividendYield = {
        ...dividendYield,
        ttmYieldOnCostGross: undefined
      };

      expect(cells(true)).toEqual([
        {kind: 'empty'},
        {kind: 'empty'},
        {kind: 'rate', value: 0.07},
        {kind: 'unbounded'}
      ]);
    });
  });
});
