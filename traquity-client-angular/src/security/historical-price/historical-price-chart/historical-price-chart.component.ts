import {Component, Input, numberAttribute, OnDestroy, OnInit, signal, WritableSignal,} from '@angular/core';
import {MatButtonToggle, MatButtonToggleGroup} from '@angular/material/button-toggle';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {MatIcon} from '@angular/material/icon';
import {MatProgressBarModule} from '@angular/material/progress-bar';
import {format} from 'date-fns';
import {ECharts} from 'echarts/core';
import {NgxEchartsDirective} from 'ngx-echarts';
import {Store} from '@ngrx/store';
import {firstValueFrom} from 'rxjs';
import {CurrencySelectComponent} from '../../../common/components/currency-select/currency-select.component';
import {TqCurrencyPipe} from '../../../common/pipe/tq-currency.pipe';
import {TqDatePipe} from '../../../common/pipe/tq-date.pipe';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';
import {DataRange, fromDateRange} from '../../../common/types/data-range';
import {ConfigApi} from '../../../gen/api/configuration';
import {HistoricalSecurityPrice, HistoricalSecurityPriceApi,} from '../../../gen/api/historical-security-price';
import {AppState} from '../../../store/app.state';
import {selectedPortfolioCurrency} from '../../../store/portfolio/portfolio.selector';
import {NotificationActions} from '../../../store/notification/notification.actions';
import {HistoricalPriceChartPipe} from './historical-price-chart.pipe';

@Component({
  selector: 'app-historical-price',
  imports: [
    NgxEchartsDirective,
    MatButtonToggleGroup,
    MatButtonToggle,
    MatSlideToggleModule,
    MatIcon,
    MatProgressBarModule,
    CurrencySelectComponent,
    HistoricalPriceChartPipe,
  ],
  providers: [
    TqCurrencyPipe,
    TqDatePipe,
    TqPercentPipe,
  ],
  templateUrl: 'historical-price-chart.component.html',
  styleUrls: ['historical-price-chart.component.scss'],
})
export class HistoricalPriceChartComponent implements OnDestroy, OnInit {
  protected currencies: string[] = [];

  selectedSecurityId: number = 0;

  protected chartInstance: ECharts | null = null;
  protected readonly selectedCurrency: WritableSignal<string>;
  protected readonly isLoading: WritableSignal<boolean> = signal(false);
  protected readonly dataAvailable: WritableSignal<boolean> = signal(true);
  protected readonly dataRange: WritableSignal<DataRange> = signal('1y');
  protected readonly percent: WritableSignal<boolean> = signal(false);
  protected readonly prices: WritableSignal<HistoricalSecurityPrice[]> = signal([]);

  constructor(
    private readonly historicalSecurityPriceApi: HistoricalSecurityPriceApi,
    private readonly configApi: ConfigApi,
    private readonly store: Store<AppState>
  ) {
    this.selectedCurrency = signal(store.selectSignal(selectedPortfolioCurrency)());
  }

  @Input({
    transform: numberAttribute,
    required: true,
  })
  set securityId(securityId: number) {
    this.selectedSecurityId = securityId;
    this.loadPrices();
  }

  async ngOnInit(): Promise<void> {
    this.currencies = await firstValueFrom(
      this.configApi.getSupportedCurrencies(),
    );
  }

  ngOnDestroy(): void {
    this.chartInstance?.dispose();
  }

  onChartInit(e: ECharts): void {
    this.chartInstance = e;
  }

  protected async changeDataRange(newRange: DataRange): Promise<void> {
    const previousRange: DataRange = this.dataRange();
    this.dataRange.set(newRange);

    // the chart keeps showing the previous range's prices when the new one cannot be loaded, so the selection follows
    if (!(await this.loadPrices())) {
      this.dataRange.set(previousRange);
    }
  }

  usePercent(percent: boolean): void {
    this.percent.set(percent);
  }

  /**
   * @param currency the currency to show the prices in
   * @returns resolves once the prices in that currency arrived or failed to load
   */
  protected async changeCurrency(currency: string | undefined): Promise<void> {
    if (currency === undefined) {
      return;
    }

    const previousCurrency: string = this.selectedCurrency();
    this.selectedCurrency.set(currency);

    // the chart keeps showing the previous currency's prices when the new one cannot be loaded, so the selection follows
    if (!(await this.loadPrices())) {
      this.selectedCurrency.set(previousCurrency);
    }
  }

  /** Loads the prices for the current range and currency into `prices`, and reports whether they arrived. */
  private async loadPrices(): Promise<boolean> {
    this.isLoading.set(true);
    const startDate: string = format(fromDateRange(this.dataRange()), 'yyyy-MM-dd');

    let prices: HistoricalSecurityPrice[];

    try {
      prices = await firstValueFrom(
        this.historicalSecurityPriceApi.getHistoricalSecurityPrices(
          this.selectedSecurityId,
          startDate,
          this.selectedCurrency(),
        ),
      );
    } catch {
      this.store.dispatch(NotificationActions.addError({message: 'The historical prices could not be loaded.'}));
      this.isLoading.set(false);
      return false;
    }

    this.dataAvailable.set(prices.length > 0);
    this.prices.set(prices);
    this.isLoading.set(false);
    return true;
  }
}
