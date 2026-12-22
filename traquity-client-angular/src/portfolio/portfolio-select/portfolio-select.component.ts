import {Component, computed, Signal,} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatDialog} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {MatSelectModule} from '@angular/material/select';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TqCurrencySymbolPipe} from '../../common/pipe/tq-currency-symbol.pipe';
import {PortfolioRead} from '../../gen/api/portfolio';
import {PortfolioCreateComponent} from '../portfolio-create/portfolio-create.component';
import {PortfolioDeleteComponent} from '../portfolio-delete/portfolio-delete.component';
import {Store} from '@ngrx/store';
import {AppState} from '../../store/app.state';
import {
  isMultipleSelectionAllowed,
  portfolios,
  portfoliosByCurrency,
  selectedPortfolioIds,
  selectedPortfolios,
} from '../../store/portfolio/portfolio.selector';
import {PortfoliosByCurrency} from '../../store/portfolio/selectors/get-all-portfolios-by-currency.selector';
import {PortfolioActions} from '../../store/portfolio/portfolio.actions';
import {PortfolioLogoUrlPipe} from '../../common/pipe/portfolio-logo-url.pipe';

@Component({
  selector: 'app-portfolio-select',
  imports: [
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    TqCurrencySymbolPipe,
    PortfolioLogoUrlPipe,
  ],
  templateUrl: './portfolio-select.component.html',
  styleUrls: ['./portfolio-select.component.scss'],
})
export class PortfolioSelectComponent {
  protected readonly multipleSelectionAllowed: Signal<boolean>;
  protected readonly allPortfoliosByCurrency: Signal<PortfoliosByCurrency>;
  protected readonly allPortfolios: Signal<PortfolioRead[]>;
  protected readonly selectedPortfolios: Signal<PortfolioRead[]>;
  protected readonly selectedPortfolioIds: Signal<number[]>;
  protected readonly selectionDisabled: Signal<boolean>;
  protected readonly availableCurrencies: Signal<string[]>;

  constructor(
    private readonly dialog: MatDialog,
    private readonly store: Store<AppState>,
  ) {
    this.multipleSelectionAllowed = this.store.selectSignal(
      isMultipleSelectionAllowed,
    );
    this.allPortfoliosByCurrency = this.store.selectSignal(portfoliosByCurrency);
    this.allPortfolios = this.store.selectSignal(portfolios);
    this.selectedPortfolios = this.store.selectSignal(selectedPortfolios);
    this.selectedPortfolioIds = this.store.selectSignal(selectedPortfolioIds);
    this.selectionDisabled = computed(
      (): boolean => this.store.selectSignal(portfolios)().length < 2,
    );
    this.availableCurrencies = computed((): string[] => {
      const portfoliosByCurrency: PortfoliosByCurrency = this.allPortfoliosByCurrency();
      return Object.keys(portfoliosByCurrency);
    });
  }

  protected onPortfolioClick(portfolio: PortfolioRead): void {
    this.store.dispatch(
      PortfolioActions.togglePortfolioSelection({portfolioId: portfolio.id}),
    );
  }

  protected createPortfolio(): void {
    this.dialog.open(PortfolioCreateComponent, {
      height: '20%',
      width: '25%',
      minHeight: '25rem',
      minWidth: '25rem',
      panelClass: 'mat-app-background',
      autoFocus: false,
      disableClose: true,
    });
  }

  protected deletePortfolio(): void {
    const portfolios: PortfolioRead[] = this.selectedPortfolios();
    if (portfolios.length !== 1) {
      return;
    }

    this.dialog.open(PortfolioDeleteComponent, {
      height: '20%',
      width: '25%',
      minHeight: '20em',
      minWidth: '25em',
      panelClass: 'mat-app-background',
      autoFocus: false,
      disableClose: true,
      data: {
        portfolio: this.selectedPortfolios()[0],
      },
    });
  }
}
