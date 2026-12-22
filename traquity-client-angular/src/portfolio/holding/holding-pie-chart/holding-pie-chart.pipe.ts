import {Pipe, PipeTransform} from '@angular/core';
import {TqCurrencyPipe} from '../../../common/pipe/tq-currency.pipe';
import {TqDecimalPipe} from '../../../common/pipe/tq-decimal.pipe';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';
import {PortfolioHolding} from '../../../gen/api/portfolio-holding';
import {SecurityLogoUrlPipe} from '../../../common/pipe/security-logo-url.pipe';
import {EChartsOption} from 'echarts';
import {holdingPieChartGeometry} from './holding-pie-chart-geometry';
import {chartToken} from '../../../common/chart/chart-token';

@Pipe({
  name: 'holdingPieChart',
  pure: true
})
export class HoldingPieChartPipe implements PipeTransform {

  private readonly surfaceColor: string = chartToken('--tq-surface-raised');
  private readonly sunkenColor: string = chartToken('--tq-surface-sunken');
  private readonly canvasColor: string = chartToken('--tq-surface-canvas');
  private readonly borderColor: string = chartToken('--tq-border-strong');
  private readonly shadowColor: string = chartToken('--tq-shadow-color');
  private readonly textColor: string = chartToken('--tq-text');
  private readonly mutedTextColor: string = chartToken('--tq-text-muted');

  constructor(private readonly tqCurrencyPipe: TqCurrencyPipe, private readonly tqPercentPipe: TqPercentPipe,
              private readonly tqDecimalPipe: TqDecimalPipe, private readonly securityLogoUrlPipe: SecurityLogoUrlPipe) {
  }

  transform(
    holdings: PortfolioHolding[],
    hideAbsoluteValues: boolean,
    currency: string,
    usePurchaseValues: boolean,
    groupingActive: boolean
  ): EChartsOption {
    if (!holdings || holdings.length === 0) {
      return {series: []};
    }

    const data = holdings.map((pos: PortfolioHolding) => {
      const relative: string = this.tqPercentPipe.transform(
        usePurchaseValues ? pos.purchaseValueRelative : pos.marketValueRelative
      );

      const absoluteCurrency: string = this.tqCurrencyPipe.transform(
        usePurchaseValues ? pos.purchaseValueAbsolute : pos.marketValueAbsolute,
        currency
      );

      const quantity: string = this.tqDecimalPipe.transform(pos.quantity, '1.0-3');
      const logoUrl: string = this.securityLogoUrlPipe.transform(pos.securityIds[0]);
      const logoRichOverride = {
        rich: {
          logo: {
            width: 18,
            height: 18,
            borderRadius: 4,
            backgroundColor: {image: logoUrl}
          }
        }
      };

      return {
        name: pos.displayName,
        value: usePurchaseValues ? pos.purchaseValueAbsolute : pos.marketValueAbsolute,
        relative,
        absolute: hideAbsoluteValues
          ? ''
          : ` ${absoluteCurrency} (${quantity}) `,
        label: logoRichOverride
      };
    });

    const labelFormatter = (params: any) =>
      `{logo|} {name| ${params.name}:} {absolute|${params.data.absolute}} {relative| ${params.data.relative} } `;

    const label = {
      formatter: labelFormatter,
      backgroundColor: this.surfaceColor,
      borderColor: this.borderColor,
      borderWidth: 1,
      borderRadius: 8,
      shadowColor: this.shadowColor,
      shadowBlur: 8,
      padding: [6, 10],
      rich: {
        logo: {
          width: 18,
          height: 18,
          borderRadius: 4,
          align: 'center' as const,
          verticalAlign: 'middle' as const
        },
        name: {
          color: this.textColor,
          align: 'center' as const,
          fontSize: 14,
          fontWeight: 500,
          lineHeight: 33
        },
        absolute: {
          color: this.mutedTextColor,
          align: 'center' as const
        },
        relative: {
          align: 'center' as const,
          color: this.textColor,
          backgroundColor: this.sunkenColor,
          padding: [4, 4, 4, 4],
          borderRadius: 4
        }
      }
    };
    const labelLine = {length: holdingPieChartGeometry.labelLineLength};

    return {
      series: [
        {
          name: '',
          type: 'pie',
          radius: [
            `${holdingPieChartGeometry.doughnutInnerRadius * 2}%`,
            `${holdingPieChartGeometry.doughnutOuterRadius * 2}%`
          ],
          startAngle: holdingPieChartGeometry.pieStartAngleDegrees,
          data,
          ...(groupingActive
            ? {
              label: {show: false},
              labelLine: {show: false},
              emphasis: {
                label: {show: false},
                labelLine: {show: false}
              }
            }
            : {
              label,
              labelLine
            }),
          itemStyle: {
            borderRadius: 2,
            borderColor: this.canvasColor,
            borderWidth: 2
          }
        }
      ]
    };
  }
}
