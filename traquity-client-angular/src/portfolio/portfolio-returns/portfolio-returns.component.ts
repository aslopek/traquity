import {Component, Signal} from '@angular/core';
import {PortfolioReturnsStore} from './store/portfolio-returns.store';
import {DateRangeSelectionComponent} from './date-range-selection/date-range-selection.component';
import {PortfolioReturnsKpisComponent} from './portfolio-returns-kpis/portfolio-returns-kpis.component';
import {PortfolioReturnsChartComponent} from './portfolio-returns-chart/portfolio-returns-chart.component';
import {TransactionOverviewComponent} from './transaction-overview/transaction-overview.component';
import {Store} from '@ngrx/store';
import {AppState} from '../../store/app.state';
import {hideAbsoluteValues} from '../../store/app-config/app-config.selector';
import {BenchmarkComponent} from './benchmark/benchmark.component';

@Component({
  selector: 'app-portfolio-returns',
  imports: [
    DateRangeSelectionComponent,
    PortfolioReturnsKpisComponent,
    PortfolioReturnsChartComponent,
    TransactionOverviewComponent,
    BenchmarkComponent
  ],
  providers: [
    PortfolioReturnsStore
  ],
  templateUrl: './portfolio-returns.component.html',
  styleUrl: './portfolio-returns.component.scss',
})
export class PortfolioReturnsComponent {

  protected readonly hideAbsoluteValues: Signal<boolean>;

  constructor(store: Store<AppState>) {
    this.hideAbsoluteValues = store.selectSignal(hideAbsoluteValues);
  }
}
