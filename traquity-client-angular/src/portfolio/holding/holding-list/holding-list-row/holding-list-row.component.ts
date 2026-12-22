import {Component, computed, inject, input, InputSignal, Signal,} from '@angular/core';
import {MatTooltipModule} from '@angular/material/tooltip';
import {Store} from '@ngrx/store';
import {TqIconComponent} from '../../../../common/components/tq-icon/tq-icon.component';
import {SecurityLogoUrlPipe} from '../../../../common/pipe/security-logo-url.pipe';
import {TqCurrencyPipe} from '../../../../common/pipe/tq-currency.pipe';
import {TqDecimalPipe} from '../../../../common/pipe/tq-decimal.pipe';
import {TqPercentPipe} from '../../../../common/pipe/tq-percent.pipe';
import {PortfolioHolding} from '../../../../gen/api/portfolio-holding';
import {hideAbsoluteValues} from '../../../../store/app-config/app-config.selector';
import {AppState} from '../../../../store/app.state';
import {MatDialog} from '@angular/material/dialog';
import {openHoldingDialog} from '../../holding-dialog/open-holding-dialog';
import {HoldingDialogData,} from '../../holding-dialog/holding-dialog.component';
import {IncomeByHolding} from '../../../../store/portfolio/portfolio.state';
import {Income} from '../../../../gen/api/portfolio-returns';
import {
  incomeByHolding,
  selectedPortfolioCurrency,
  selectedPortfolioIds,
  useHoldingPurchaseValues,
} from '../../../../store/portfolio/portfolio.selector';

@Component({
  selector: 'app-holding-list-row',
  imports: [
    TqCurrencyPipe,
    TqPercentPipe,
    TqIconComponent,
    TqDecimalPipe,
    SecurityLogoUrlPipe,
    MatTooltipModule,
  ],
  templateUrl: './holding-list-row.component.html',
  styleUrl: './holding-list-row.component.scss',
})
export class HoldingListRowComponent {
  readonly holding: InputSignal<PortfolioHolding> = input.required<PortfolioHolding>();

  protected readonly portfolioCurrency: Signal<string>;
  protected readonly usePurchaseValues: Signal<boolean>;
  protected readonly hideAbsoluteValues: Signal<boolean>;
  protected readonly portfolioIds: Signal<number[]>;
  protected readonly holdingIncome: Signal<Income | undefined>;
  private readonly dialog: MatDialog = inject(MatDialog);

  constructor(store: Store<AppState>) {
    this.portfolioCurrency = store.selectSignal(selectedPortfolioCurrency);
    this.usePurchaseValues = store.selectSignal(useHoldingPurchaseValues);
    this.hideAbsoluteValues = store.selectSignal(hideAbsoluteValues);
    this.portfolioIds = store.selectSignal(selectedPortfolioIds);
    const income: Signal<IncomeByHolding> = store.selectSignal(incomeByHolding);
    this.holdingIncome = computed((): Income | undefined => income()[this.holding().securityIds[0]]);
  }

  protected openHoldingDialog(): void {
    openHoldingDialog(this.dialog, {
      portfolioIds: this.portfolioIds(),
      securityIds: this.holding().securityIds,
      displayName: this.holding().displayName,
    } satisfies HoldingDialogData);
  }
}
