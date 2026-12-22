import {Component, inject, Signal} from '@angular/core';
import {PortfolioReturnsStore, ReadablePortfolioReturnsStore} from '../store/portfolio-returns.store';
import {TqCurrencyPipe} from '../../../common/pipe/tq-currency.pipe';
import {TqDatePipe} from '../../../common/pipe/tq-date.pipe';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store/app.state';
import {selectedPortfolioCurrency} from '../../../store/portfolio/portfolio.selector';
import {hideAbsoluteValues} from '../../../store/app-config/app-config.selector';
import {ObfuscatedValueComponent} from '../../../common/components/obfuscated-value/obfuscated-value.component';
import {DateRanges} from '../store/computed/date-ranges';
import {PortfolioReturnsKpis} from '../store/computed/portfolio-returns-kpis';

@Component({
  selector: 'app-portfolio-returns-kpis',
  imports: [
    TqCurrencyPipe,
    TqPercentPipe,
    ObfuscatedValueComponent,
    TqDatePipe
  ],
  templateUrl: './portfolio-returns-kpis.component.html',
  styleUrl: './portfolio-returns-kpis.component.scss',
})
export class PortfolioReturnsKpisComponent {

  private readonly portfolioReturnsStore: ReadablePortfolioReturnsStore = inject(PortfolioReturnsStore);
  protected readonly dateRanges: Signal<DateRanges> = this.portfolioReturnsStore.dateRanges;
  protected readonly kpis: Signal<PortfolioReturnsKpis> = this.portfolioReturnsStore.kpis;
  protected readonly currency: Signal<string>;
  protected readonly hideAbsoluteValues: Signal<boolean>;
  protected readonly xirr: Signal<number> = this.portfolioReturnsStore.extendedInternalRateOfReturn;

  constructor(store: Store<AppState>) {
    this.currency = store.selectSignal(selectedPortfolioCurrency);
    this.hideAbsoluteValues = store.selectSignal(hideAbsoluteValues);
  }
}
