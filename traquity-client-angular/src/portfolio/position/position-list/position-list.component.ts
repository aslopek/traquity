import {Component, inject, Signal,} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {MatTooltipModule} from '@angular/material/tooltip';
import {Store} from '@ngrx/store';
import {PerformanceLabelComponent} from '../../../common/components/performance-label/performance-label.component';
import {TqCurrencyPipe} from '../../../common/pipe/tq-currency.pipe';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';
import {
  groupBreakdownDialogData,
  openPerformanceBreakdownDialog,
  portfolioBreakdownDialogData,
} from '../../performance-breakdown/performance-breakdown-dialog/open-performance-breakdown-dialog';
import {hideAbsoluteValues} from '../../../store/app-config/app-config.selector';
import {AppState} from '../../../store/app.state';
import {Positions} from '../../../store/portfolio/portfolio.state';
import {
  groupedPositions, positions, selectedPortfolioCurrency, selectedPortfolioIds, usePositionPurchaseValues,
} from '../../../store/portfolio/portfolio.selector';
import {GroupedPositions, PositionGroup} from '../../../store/portfolio/position-grouping/position-group.type';
import {PositionGroupTextPipe} from '../position-group-text.pipe';
import {PositionListRowComponent} from './position-list-row/position-list-row.component';

@Component({
  selector: 'app-position-list',
  imports: [
    TqCurrencyPipe,
    PerformanceLabelComponent,
    MatTooltipModule,
    PositionListRowComponent,
    PositionGroupTextPipe,
  ],
  providers: [TqCurrencyPipe, TqPercentPipe, PositionGroupTextPipe],
  templateUrl: './position-list.component.html',
  styleUrl: './position-list.component.scss',
})
export class PositionListComponent {
  protected readonly portfolioCurrency: Signal<string>;
  protected readonly usePurchaseValues: Signal<boolean>;
  protected readonly portfolioComposition: Signal<Positions>;
  protected readonly grouping: Signal<GroupedPositions>;
  protected readonly hideAbsoluteValues: Signal<boolean>;
  protected readonly portfolioIds: Signal<number[]>;
  private readonly dialog: MatDialog = inject(MatDialog);

  constructor(store: Store<AppState>) {
    this.portfolioCurrency = store.selectSignal(selectedPortfolioCurrency);
    this.usePurchaseValues = store.selectSignal(usePositionPurchaseValues);
    this.portfolioComposition = store.selectSignal(positions);
    this.grouping = store.selectSignal(groupedPositions);
    this.hideAbsoluteValues = store.selectSignal(hideAbsoluteValues);
    this.portfolioIds = store.selectSignal(selectedPortfolioIds);
  }

  protected openGroupBreakdown(group: PositionGroup): void {
    openPerformanceBreakdownDialog(this.dialog, groupBreakdownDialogData(group, this.portfolioIds()));
  }

  protected openPortfolioBreakdown(): void {
    openPerformanceBreakdownDialog(this.dialog, portfolioBreakdownDialogData(this.portfolioIds()));
  }
}
