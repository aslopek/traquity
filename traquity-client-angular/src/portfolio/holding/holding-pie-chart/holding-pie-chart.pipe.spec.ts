import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {EChartsOption} from 'echarts';
import {HoldingPieChartPipe} from './holding-pie-chart.pipe';
import {SecurityLogoUrlPipe} from '../../../common/pipe/security-logo-url.pipe';
import {TqCurrencyPipe} from '../../../common/pipe/tq-currency.pipe';
import {TqDecimalPipe} from '../../../common/pipe/tq-decimal.pipe';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';
import {PortfolioHolding} from '../../../gen/api/portfolio-holding';
import {portfolioHoldingFactory} from '../../../testing/portfolio-holding.factory';
import {holdingPieChartGeometry} from './holding-pie-chart-geometry';

type LabelState = {
  show?: boolean
  length?: number
  alignTo?: string
};

type PieSeries = {
  data: { name: string }[]
  radius: [string, string]
  label: LabelState
  labelLine: LabelState
  emphasis?: { label: LabelState, labelLine: LabelState }
};

function seriesOf(options: EChartsOption): PieSeries {
  return (options.series as PieSeries[])[0];
}

describe('HoldingPieChartPipe', (): void => {
  let holdings: PortfolioHolding[];
  let pipe: HoldingPieChartPipe;

  beforeEach((): void => {
    holdings = [
      portfolioHoldingFactory({securityIds: [1], displayName: 'Small', marketValueAbsolute: 100}),
      portfolioHoldingFactory({securityIds: [2], displayName: 'Large', marketValueAbsolute: 900})
    ];

    pipe = new HoldingPieChartPipe(
      {transform: jest.fn((): string => '$1,000.00')} as unknown as TqCurrencyPipe,
      {transform: jest.fn((): string => '10.00%')} as unknown as TqPercentPipe,
      {transform: jest.fn((): string => '10')} as unknown as TqDecimalPipe,
      {transform: jest.fn((): string => '/securities/logo')} as unknown as SecurityLogoUrlPipe
    );
  });

  it('shows the per-holding labels and their leader lines while grouping is inactive', (): void => {
    const series: PieSeries = seriesOf(pipe.transform(holdings, false, 'USD', false, false));
    expect(series.label.show).toBeUndefined();
    expect(series.labelLine.length).toBe(holdingPieChartGeometry.labelLineLength);
  });

  it('leaves each label on the ray of its own slice instead of pinning it to the canvas edge', (): void => {
    const series: PieSeries = seriesOf(pipe.transform(holdings, false, 'USD', false, false));
    expect(series.label.alignTo).toBeUndefined();
  });

  it('hides the per-holding labels and their leader lines while grouping is active', (): void => {
    const series: PieSeries = seriesOf(pipe.transform(holdings, false, 'USD', false, true));
    expect(series.label.show).toBe(false);
    expect(series.labelLine.show).toBe(false);
    expect(series.emphasis?.label.show).toBe(false);
    expect(series.emphasis?.labelLine.show).toBe(false);
  });

  it('draws the donut the group ring is measured against', (): void => {
    const series: PieSeries = seriesOf(pipe.transform(holdings, false, 'USD', false, true));
    expect(series.radius).toEqual([
      `${holdingPieChartGeometry.doughnutInnerRadius * 2}%`,
      `${holdingPieChartGeometry.doughnutOuterRadius * 2}%`
    ]);
  });

  it('keeps the incoming holding order, so a group\'s segments stay contiguous', (): void => {
    const series: PieSeries = seriesOf(pipe.transform(holdings, false, 'USD', false, true));
    expect(series.data.map((item: { name: string }): string => item.name)).toEqual(['Small', 'Large']);
  });

  it('returns an empty series for no holdings', (): void => {
    expect(pipe.transform([], false, 'USD', false, false)).toEqual({series: []});
  });
});
