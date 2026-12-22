import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {signal, Signal, WritableSignal} from '@angular/core';
import {RebasedPortfolioValue} from './rebased-portfolio-value.type';
import {PortfolioReturnsKpis, portfolioReturnsKpis} from './portfolio-returns-kpis';
import {dateRangeGrowth} from './date-range-growth';

jest.mock('./date-range-growth', (): unknown => ({dateRangeGrowth: jest.fn()}));

type DateRangeGrowthFunction = typeof dateRangeGrowth;

describe('portfolioReturnsKpis', (): void => {
  let dateRangeGrowthMock: jest.Mock<DateRangeGrowthFunction>;
  let portfolioValues: WritableSignal<RebasedPortfolioValue[]>;
  let isRebased: WritableSignal<boolean>;
  let last: RebasedPortfolioValue;

  beforeEach((): void => {
    dateRangeGrowthMock = dateRangeGrowth as unknown as jest.Mock<DateRangeGrowthFunction>;
    dateRangeGrowthMock.mockReset();
    dateRangeGrowthMock.mockReturnValue({growthAbsolute: 15, growthRelative: 0.15});
    last = {
      date: '2026-01-01',
      investedCapital: 100,
      cashPosition: 25,
      absoluteValue: 125,
      performanceAbsolute: 25,
      performanceRelative: 0.25
    };
    portfolioValues = signal<RebasedPortfolioValue[]>([last]);
    isRebased = signal<boolean>(false);
  });

  function result(): Signal<PortfolioReturnsKpis> {
    return portfolioReturnsKpis(portfolioValues, isRebased);
  }

  it('takes the growth from the date range growth at the last absolute value', (): void => {
    const expectedPortfolioValues: RebasedPortfolioValue[] = portfolioValues();

    expect(result()()).toEqual({
      investedCapital: 100,
      cashPosition: 25,
      cashPositionRelativeToAbsoluteValue: 0.2,
      absoluteValue: 125,
      dateRange: {growthAbsolute: 15, growthRelative: 0.15}
    });
    expect(dateRangeGrowthMock.mock.calls).toEqual([[expectedPortfolioValues, false, 125]]);
  });

  it('hands rebased portfolio values over as rebased', (): void => {
    const first: RebasedPortfolioValue = {...last, date: '2025-12-31', investedCapital: 60};
    const expectedPortfolioValues: RebasedPortfolioValue[] = [first, last];
    portfolioValues.set(expectedPortfolioValues);
    isRebased.set(true);

    expect(result()()).toEqual({
      investedCapital: 40,
      cashPosition: 25,
      cashPositionRelativeToAbsoluteValue: 0.2,
      absoluteValue: 125,
      dateRange: {growthAbsolute: 15, growthRelative: 0.15}
    });
    expect(dateRangeGrowthMock.mock.calls).toEqual([[expectedPortfolioValues, true, 125]]);
  });

  it('is empty without portfolio values', (): void => {
    portfolioValues.set([]);

    expect(result()()).toEqual({
      investedCapital: 0,
      cashPosition: 0,
      cashPositionRelativeToAbsoluteValue: 0,
      absoluteValue: 0,
      dateRange: {growthAbsolute: 0, growthRelative: 0}
    });
    expect(dateRangeGrowthMock).not.toHaveBeenCalled();
  });

  it('relates the cash position to the absolute value shown beside it', (): void => {
    expect(result()().cashPositionRelativeToAbsoluteValue).toBe(0.2);
    expect(result()().absoluteValue).toBe(125);
  });

  it('reports a full share for a portfolio holding only cash', (): void => {
    portfolioValues.set([{...last, cashPosition: 1485.81, absoluteValue: 1485.81}]);

    expect(result()().cashPositionRelativeToAbsoluteValue).toBe(1);
  });

  it('reports an unbounded share for a portfolio whose displayed value is 0 but which holds cash', (): void => {
    portfolioValues.set([{...last, cashPosition: 1485.81, absoluteValue: 0}]);

    expect(result()().cashPositionRelativeToAbsoluteValue).toBe('infinity');
  });

  it('reports a zero share for an empty portfolio', (): void => {
    portfolioValues.set([{...last, cashPosition: 0, absoluteValue: 0}]);

    expect(result()().cashPositionRelativeToAbsoluteValue).toBe(0);
  });

  it('reports a zero share for a portfolio without cash', (): void => {
    portfolioValues.set([{...last, cashPosition: 0, absoluteValue: 50}]);

    expect(result()().cashPositionRelativeToAbsoluteValue).toBe(0);
  });
});
