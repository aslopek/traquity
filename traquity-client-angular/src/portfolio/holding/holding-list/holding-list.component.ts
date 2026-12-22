import {Component, inject, Signal,} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {MatTooltipModule} from '@angular/material/tooltip';
import {Store} from '@ngrx/store';
import {ReturnLabelComponent} from '../../../common/components/return-label/return-label.component';
import {TqCurrencyPipe} from '../../../common/pipe/tq-currency.pipe';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';
import {
  groupBreakdownDialogData,
  openReturnsBreakdownDialog,
  portfolioBreakdownDialogData,
} from '../../returns-breakdown/returns-breakdown-dialog/open-returns-breakdown-dialog';
import {hideAbsoluteValues} from '../../../store/app-config/app-config.selector';
import {AppState} from '../../../store/app.state';
import {Holdings} from '../../../store/portfolio/portfolio.state';
import {
  groupedHoldings, holdings, selectedPortfolioCurrency, selectedPortfolioIds, useHoldingPurchaseValues,
} from '../../../store/portfolio/portfolio.selector';
import {GroupedHoldings, HoldingGroup} from '../../../store/portfolio/holding-grouping/holding-group.type';
import {HoldingGroupTextPipe} from '../holding-group-text.pipe';
import {HoldingListRowComponent} from './holding-list-row/holding-list-row.component';

@Component({
  selector: 'app-holding-list',
  imports: [
    TqCurrencyPipe,
    ReturnLabelComponent,
    MatTooltipModule,
    HoldingListRowComponent,
    HoldingGroupTextPipe,
  ],
  providers: [TqCurrencyPipe, TqPercentPipe, HoldingGroupTextPipe],
  templateUrl: './holding-list.component.html',
  styleUrl: './holding-list.component.scss',
})
export class HoldingListComponent {
  protected readonly portfolioCurrency: Signal<string>;
  protected readonly usePurchaseValues: Signal<boolean>;
  protected readonly portfolioComposition: Signal<Holdings>;
  protected readonly grouping: Signal<GroupedHoldings>;
  protected readonly hideAbsoluteValues: Signal<boolean>;
  protected readonly portfolioIds: Signal<number[]>;
  private readonly dialog: MatDialog = inject(MatDialog);

  constructor(store: Store<AppState>) {
    this.portfolioCurrency = store.selectSignal(selectedPortfolioCurrency);
    this.usePurchaseValues = store.selectSignal(useHoldingPurchaseValues);
    this.portfolioComposition = store.selectSignal(holdings);
    this.grouping = store.selectSignal(groupedHoldings);
    this.hideAbsoluteValues = store.selectSignal(hideAbsoluteValues);
    this.portfolioIds = store.selectSignal(selectedPortfolioIds);
  }

  protected openGroupBreakdown(group: HoldingGroup): void {
    openReturnsBreakdownDialog(this.dialog, groupBreakdownDialogData(group, this.portfolioIds()));
  }

  protected openPortfolioBreakdown(): void {
    openReturnsBreakdownDialog(this.dialog, portfolioBreakdownDialogData(this.portfolioIds()));
  }
}
