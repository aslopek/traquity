import {Component, computed, inject, input, InputSignal, Signal,} from '@angular/core';
import {MatTooltipModule} from '@angular/material/tooltip';
import {Store} from '@ngrx/store';
import {TqIconComponent} from '../../../../common/components/tq-icon/tq-icon.component';
import {SecurityLogoUrlPipe} from '../../../../common/pipe/security-logo-url.pipe';
import {TqCurrencyPipe} from '../../../../common/pipe/tq-currency.pipe';
import {TqDecimalPipe} from '../../../../common/pipe/tq-decimal.pipe';
import {TqPercentPipe} from '../../../../common/pipe/tq-percent.pipe';
import {PortfolioPosition} from '../../../../gen/api/portfolio-position';
import {hideAbsoluteValues} from '../../../../store/app-config/app-config.selector';
import {AppState} from '../../../../store/app.state';
import {MatDialog} from '@angular/material/dialog';
import {openPositionDialog} from '../../position-dialog/open-position-dialog';
import {PositionDialogData,} from '../../position-dialog/position-dialog.component';
import {IncomeByPosition} from '../../../../store/portfolio/portfolio.state';
import {Performance} from '../../../../gen/api/portfolio-returns';
import {
  incomeByPosition,
  selectedPortfolioCurrency,
  selectedPortfolioIds,
  usePositionPurchaseValues,
} from '../../../../store/portfolio/portfolio.selector';

@Component({
  selector: 'app-position-list-row',
  imports: [
    TqCurrencyPipe,
    TqPercentPipe,
    TqIconComponent,
    TqDecimalPipe,
    SecurityLogoUrlPipe,
    MatTooltipModule,
  ],
  templateUrl: './position-list-row.component.html',
  styleUrl: './position-list-row.component.scss',
})
export class PositionListRowComponent {
  readonly position: InputSignal<PortfolioPosition> = input.required<PortfolioPosition>();

  protected readonly portfolioCurrency: Signal<string>;
  protected readonly usePurchaseValues: Signal<boolean>;
  protected readonly hideAbsoluteValues: Signal<boolean>;
  protected readonly portfolioIds: Signal<number[]>;
  protected readonly positionIncome: Signal<Performance | undefined>;
  private readonly dialog: MatDialog = inject(MatDialog);

  constructor(store: Store<AppState>) {
    this.portfolioCurrency = store.selectSignal(selectedPortfolioCurrency);
    this.usePurchaseValues = store.selectSignal(usePositionPurchaseValues);
    this.hideAbsoluteValues = store.selectSignal(hideAbsoluteValues);
    this.portfolioIds = store.selectSignal(selectedPortfolioIds);
    const income: Signal<IncomeByPosition> = store.selectSignal(incomeByPosition);
    this.positionIncome = computed((): Performance | undefined => income()[this.position().securityIds[0]]);
  }

  protected openPositionDialog(): void {
    openPositionDialog(this.dialog, {
      portfolioIds: this.portfolioIds(),
      securityIds: this.position().securityIds,
      displayName: this.position().displayName,
    } satisfies PositionDialogData);
  }
}
