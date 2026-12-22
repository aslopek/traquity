import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {signal, Signal, WritableSignal} from '@angular/core';
import {rebasedPortfolioValueFactory} from '../../../../testing/rebased-portfolio-value.factory';
import {BenchmarkResult} from '../benchmark/benchmark.type';
import {RebasedPortfolioValue} from './rebased-portfolio-value.type';
import {relativeTo} from './portfolio-values';
import {dateRangeGrowth} from './date-range-growth';
import {BenchmarkOutcome, benchmarkOutcomes} from './benchmark-outcomes';

jest.mock('./portfolio-values', (): unknown => ({relativeTo: jest.fn()}));
jest.mock('./date-range-growth', (): unknown => ({dateRangeGrowth: jest.fn()}));

type RelativeToFunction = typeof relativeTo;
type DateRangeGrowthFunction = typeof dateRangeGrowth;

describe('benchmarkOutcomes', (): void => {
  let relativeToMock: jest.Mock<RelativeToFunction>;
  let dateRangeGrowthMock: jest.Mock<DateRangeGrowthFunction>;
  let benchmarkResult: WritableSignal<BenchmarkResult | [BenchmarkResult, BenchmarkResult] | null>;
  let portfolioValues: WritableSignal<RebasedPortfolioValue[]>;
  let isRebased: WritableSignal<boolean>;
  let result: Signal<BenchmarkOutcome[]>;

  beforeEach((): void => {
    relativeToMock = relativeTo as unknown as jest.Mock<RelativeToFunction>;
    relativeToMock.mockReset();
    relativeToMock.mockReturnValue(0.25);
    dateRangeGrowthMock = dateRangeGrowth as unknown as jest.Mock<DateRangeGrowthFunction>;
    dateRangeGrowthMock.mockReset();
    dateRangeGrowthMock.mockReturnValue({growthAbsolute: 20, growthRelative: 0.2});

    benchmarkResult = signal<BenchmarkResult | [BenchmarkResult, BenchmarkResult] | null>({
      name: 'Line',
      values: [100, 120]
    });

    portfolioValues = signal<RebasedPortfolioValue[]>([
      rebasedPortfolioValueFactory({date: '2026-11-19', valueAbsolute: 110}),
      rebasedPortfolioValueFactory({date: '2026-11-20', valueAbsolute: 150})
    ]);
    isRebased = signal<boolean>(false);
    result = benchmarkOutcomes(benchmarkResult, portfolioValues, isRebased);
  });

  it('measures the portfolio\'s last value against the line\'s last value', (): void => {
    const expectedPortfolioValues: RebasedPortfolioValue[] = portfolioValues();

    expect(result()).toEqual([{
      name: 'Line',
      valuedOn: '2026-11-20',
      portfolioLeadAbsolute: 30,
      portfolioLeadRelative: 0.25,
      growthAbsolute: 20,
      growthRelative: 0.2
    }]);
    expect(relativeToMock.mock.calls).toEqual([[30, 120]]);
    expect(dateRangeGrowthMock.mock.calls).toEqual([[expectedPortfolioValues, false, 120]]);
  });

  it('is empty without a drawn line', (): void => {
    benchmarkResult.set(null);

    expect(result()).toEqual([]);
    expect(relativeToMock).not.toHaveBeenCalled();
    expect(dateRangeGrowthMock).not.toHaveBeenCalled();
  });

  it('is empty without portfolio values', (): void => {
    portfolioValues.set([]);

    expect(result()).toEqual([]);
    expect(relativeToMock).not.toHaveBeenCalled();
    expect(dateRangeGrowthMock).not.toHaveBeenCalled();
  });

  it('shows one outcome per line, in the lines\' order', (): void => {
    const expectedPortfolioValues: RebasedPortfolioValue[] = portfolioValues();
    benchmarkResult.set([
      {
        name: 'Lucky',
        values: [100, 200]
      },
      {
        name: 'Unlucky',
        values: [100, 100]
      }
    ]);
    relativeToMock.mockReturnValueOnce(-0.25).mockReturnValueOnce(0.5);
    dateRangeGrowthMock
      .mockReturnValueOnce({growthAbsolute: 100, growthRelative: 1})
      .mockReturnValueOnce({growthAbsolute: 0, growthRelative: 0});

    expect(result()).toEqual([
      {
        name: 'Lucky',
        valuedOn: '2026-11-20',
        portfolioLeadAbsolute: -50,
        portfolioLeadRelative: -0.25,
        growthAbsolute: 100,
        growthRelative: 1
      },
      {
        name: 'Unlucky',
        valuedOn: '2026-11-20',
        portfolioLeadAbsolute: 50,
        portfolioLeadRelative: 0.5,
        growthAbsolute: 0,
        growthRelative: 0
      }
    ]);
    expect(relativeToMock.mock.calls).toEqual([
      [-50, 200],
      [50, 100]
    ]);
    expect(dateRangeGrowthMock.mock.calls).toEqual([
      [expectedPortfolioValues, false, 200],
      [expectedPortfolioValues, false, 100]
    ]);
  });

  it('relates the portfolio\'s lead to a line ending at 0', (): void => {
    benchmarkResult.set({
      name: 'Line',
      values: [100, 0]
    });

    result();

    expect(relativeToMock.mock.calls).toEqual([[150, 0]]);
  });

  it('hands over rebased portfolio values as rebased', (): void => {
    const expectedPortfolioValues: RebasedPortfolioValue[] = portfolioValues();
    isRebased.set(true);

    result();

    expect(dateRangeGrowthMock.mock.calls).toEqual([[expectedPortfolioValues, true, 120]]);
  });

  it('follows new portfolio values and a new line', (): void => {
    result();
    relativeToMock.mockClear();
    dateRangeGrowthMock.mockClear();
    const newPortfolioValues: RebasedPortfolioValue[] = [
      rebasedPortfolioValueFactory({date: '2026-11-20', valueAbsolute: 150}),
      rebasedPortfolioValueFactory({date: '2026-11-21', valueAbsolute: 160})
    ];
    portfolioValues.set(newPortfolioValues);
    benchmarkResult.set({
      name: 'Line',
      values: [100, 140
      ]});

    expect(result()).toEqual([{
      name: 'Line',
      valuedOn: '2026-11-21',
      portfolioLeadAbsolute: 20,
      portfolioLeadRelative: 0.25,
      growthAbsolute: 20,
      growthRelative: 0.2
    }]);
    expect(relativeToMock.mock.calls).toEqual([[20, 140]]);
    expect(dateRangeGrowthMock.mock.calls).toEqual([[newPortfolioValues, false, 140]]);
  });
});
