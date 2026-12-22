import {Component, inject, OnDestroy, Signal} from '@angular/core';
import {PortfolioReturnsStore, ReadablePortfolioReturnsStore} from '../store/portfolio-returns.store';
import {RebasedPortfolioValue} from '../store/computed/rebased-portfolio-value.type';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store/app.state';
import {selectedPortfolioCurrency} from '../../../store/portfolio/portfolio.selector';
import {hideAbsoluteValues} from '../../../store/app-config/app-config.selector';
import {ECharts} from 'echarts/core';
import {NgxEchartsDirective} from 'ngx-echarts';
import {PortfolioReturnsChartPipe} from './portfolio-returns-chart.pipe';
import {TqCurrencyPipe} from '../../../common/pipe/tq-currency.pipe';
import {TqDatePipe} from '../../../common/pipe/tq-date.pipe';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';
import {MatSlideToggle} from '@angular/material/slide-toggle';
import {BenchmarkResult} from '../store/benchmark/benchmark.type';

@Component({
  selector: 'app-portfolio-returns-chart',
  imports: [
    NgxEchartsDirective,
    PortfolioReturnsChartPipe,
    MatSlideToggle
  ],
  providers: [
    TqCurrencyPipe,
    TqDatePipe,
    TqPercentPipe
  ],
  templateUrl: './portfolio-returns-chart.component.html',
  styleUrl: './portfolio-returns-chart.component.scss',
})
export class PortfolioReturnsChartComponent implements OnDestroy {

  private readonly portfolioReturnsStore: ReadablePortfolioReturnsStore = inject(PortfolioReturnsStore);
  protected readonly addCashToAbsoluteValue: Signal<boolean> = this.portfolioReturnsStore.addCashToAbsoluteValue;
  protected readonly benchmark: Signal<BenchmarkResult | [BenchmarkResult, BenchmarkResult] | null> = this.portfolioReturnsStore.benchmarkResult;
  protected readonly currency: Signal<string>;
  protected readonly portfolioValues: Signal<RebasedPortfolioValue[]> = this.portfolioReturnsStore.portfolioValues;
  protected readonly filteredPortfolioValues: Signal<boolean> = this.portfolioReturnsStore.filteredPortfolioValues;
  protected readonly hideAbsoluteValues: Signal<boolean>;
  protected readonly showInvestedCapital: Signal<boolean> = this.portfolioReturnsStore.showInvestedCapital;

  private chartInstance: ECharts | null = null;

  constructor(store: Store<AppState>) {
    this.currency = store.selectSignal(selectedPortfolioCurrency);
    this.hideAbsoluteValues = store.selectSignal(hideAbsoluteValues);
  }

  ngOnDestroy(): void {
    this.chartInstance?.dispose();
  }

  protected onChartInit(e: ECharts): void {
    this.chartInstance = e;
  }

  protected setAddCashToAbsoluteValue(addCashToAbsoluteValue: boolean): void {
    this.portfolioReturnsStore.setAddCashToAbsoluteValue(addCashToAbsoluteValue);
  }

  protected setShowInvestedCapital(showInvestedCapital: boolean): void {
    this.portfolioReturnsStore.setShowInvestedCapital(showInvestedCapital);
  }
}
