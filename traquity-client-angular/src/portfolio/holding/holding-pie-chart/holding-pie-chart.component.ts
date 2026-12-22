import {Component, inject, OnDestroy, Signal, signal, WritableSignal,} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {NgxEchartsDirective} from 'ngx-echarts';
import {TqIconComponent} from '../../../common/components/tq-icon/tq-icon.component';
import {SecurityLogoUrlPipe} from '../../../common/pipe/security-logo-url.pipe';
import {TqCurrencyPipe} from '../../../common/pipe/tq-currency.pipe';
import {TqDecimalPipe} from '../../../common/pipe/tq-decimal.pipe';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';
import {openHoldingDialog} from '../holding-dialog/open-holding-dialog';
import {HoldingDialogData} from '../holding-dialog/holding-dialog.component';
import {
  groupBreakdownDialogData,
  openReturnsBreakdownDialog,
  portfolioBreakdownDialogData,
} from '../../returns-breakdown/returns-breakdown-dialog/open-returns-breakdown-dialog';
import {hideAbsoluteValues} from '../../../store/app-config/app-config.selector';
import {ECElementEvent, ECharts} from 'echarts/core';
import {AppState} from '../../../store/app.state';
import {
  groupedHoldings, holdings, selectedPortfolioCurrency, selectedPortfolioIds, useHoldingPurchaseValues,
} from '../../../store/portfolio/portfolio.selector';
import {Holdings} from '../../../store/portfolio/portfolio.state';
import {GroupedHoldings, HoldingGroup} from '../../../store/portfolio/holding-grouping/holding-group.type';
import {HoldingPieChartPipe} from './holding-pie-chart.pipe';
import {HoldingGroupTextPipe} from '../holding-group-text.pipe';
import {HoldingGroupArc, HoldingGroupArcsPipe} from './holding-group-arcs.pipe';
import {HoldingPieChartGeometry, holdingPieChartGeometry} from './holding-pie-chart-geometry';
import {PortfolioHolding} from '../../../gen/api/portfolio-holding';

type HoverPoint = {
  x: number
  y: number
};

@Component({
  selector: 'app-holding-pie-chart',
  imports: [TqCurrencyPipe, TqPercentPipe, TqDecimalPipe, NgxEchartsDirective, HoldingPieChartPipe, HoldingGroupArcsPipe,
    TqIconComponent, SecurityLogoUrlPipe],
  providers: [TqCurrencyPipe, TqDecimalPipe, TqPercentPipe, HoldingGroupTextPipe, HoldingGroupArcsPipe, SecurityLogoUrlPipe],
  templateUrl: './holding-pie-chart.component.html',
  styleUrl: './holding-pie-chart.component.scss',
})
export class HoldingPieChartComponent implements OnDestroy {
  private chartInstance: ECharts | null = null;

  protected readonly geometry: HoldingPieChartGeometry = holdingPieChartGeometry;

  protected readonly hideAbsoluteValues: Signal<boolean>;
  protected readonly currency: Signal<string>;
  protected readonly usePurchaseValues: Signal<boolean>;
  protected readonly portfolioComposition: Signal<Holdings>;
  protected readonly grouping: Signal<GroupedHoldings>;

  protected readonly hoveredHolding: WritableSignal<PortfolioHolding | null> = signal(null);
  protected readonly hoverPoint: WritableSignal<HoverPoint | null> = signal(null);

  protected readonly hoveredGroupArc: WritableSignal<HoldingGroupArc | null> = signal(null);
  protected readonly groupHoverPoint: WritableSignal<HoverPoint | null> = signal(null);

  protected readonly portfolioIds: Signal<number[]>;
  private readonly dialog: MatDialog = inject(MatDialog);

  constructor(store: Store<AppState>) {
    this.hideAbsoluteValues = store.selectSignal(hideAbsoluteValues);
    this.currency = store.selectSignal(selectedPortfolioCurrency);
    this.usePurchaseValues = store.selectSignal(useHoldingPurchaseValues);
    this.portfolioComposition = store.selectSignal(holdings);
    this.grouping = store.selectSignal(groupedHoldings);
    this.portfolioIds = store.selectSignal(selectedPortfolioIds);
  }

  ngOnDestroy(): void {
    if (this.chartInstance != null) {
      this.chartInstance.dispose();
    }
  }

  protected onChartInit(e: ECharts): void {
    this.chartInstance = e;
  }

  protected onChartMouseOver(event: ECElementEvent): void {
    if (event.componentType !== 'series' || event.dataIndex == null || event.event == null) {
      return;
    }

    const holding: PortfolioHolding | undefined = this.grouping().holdings[event.dataIndex];
    if (holding == null) {
      return;
    }

    this.hoveredHolding.set(holding);
    this.hoverPoint.set({x: event.event.offsetX, y: event.event.offsetY});
  }

  protected onChartMouseOut(): void {
    this.hoveredHolding.set(null);
    this.hoverPoint.set(null);
  }

  protected onChartClick(event: ECElementEvent): void {
    if (event.componentType !== 'series' || event.dataIndex == null) {
      return;
    }

    const holding: PortfolioHolding | undefined = this.grouping().holdings[event.dataIndex];
    if (holding == null) {
      return;
    }

    openHoldingDialog(this.dialog, {
      portfolioIds: this.portfolioIds(),
      securityIds: holding.securityIds,
      displayName: holding.displayName,
    } satisfies HoldingDialogData);
  }

  protected openGroupBreakdown(index: number): void {
    const group: HoldingGroup | undefined = this.grouping().groups[index];
    if (group == null) {
      return;
    }

    openReturnsBreakdownDialog(this.dialog, groupBreakdownDialogData(group, this.portfolioIds()));
  }

  protected openPortfolioBreakdown(): void {
    openReturnsBreakdownDialog(this.dialog, portfolioBreakdownDialogData(this.portfolioIds()));
  }

  protected onGroupArcMouseMove(event: MouseEvent, arc: HoldingGroupArc): void {
    this.hoveredGroupArc.set(arc);
    this.groupHoverPoint.set({x: event.offsetX, y: event.offsetY});
  }

  protected onGroupArcMouseLeave(): void {
    this.hoveredGroupArc.set(null);
    this.groupHoverPoint.set(null);
  }
}
