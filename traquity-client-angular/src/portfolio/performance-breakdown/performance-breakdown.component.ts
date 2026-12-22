import {Component, computed, inject, input, InputSignal, Signal} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {Store} from '@ngrx/store';
import {AppState} from '../../store/app.state';
import {hideAbsoluteValues} from '../../store/app-config/app-config.selector';
import {PerformanceLabelComponent} from '../../common/components/performance-label/performance-label.component';
import {ObfuscatedValueComponent} from '../../common/components/obfuscated-value/obfuscated-value.component';
import {TqCurrencyPipe} from '../../common/pipe/tq-currency.pipe';
import {TqDatePipe} from '../../common/pipe/tq-date.pipe';
import {CostBasisBreakdownPipe} from './cost-basis-breakdown.pipe';
import {RateOfReturnComponent} from './rate-of-return/rate-of-return.component';
import {LoadPerformanceBreakdownArgs} from './store/effects/load-performance-breakdown';
import {PerformanceBreakdownStore, ReadablePerformanceBreakdownStore} from './store/performance-breakdown.store';

@Component({
  selector: 'app-performance-breakdown',
  imports: [
    MatIconModule,
    MatTooltipModule,
    TqCurrencyPipe,
    TqDatePipe,
    PerformanceLabelComponent,
    ObfuscatedValueComponent,
    CostBasisBreakdownPipe,
    RateOfReturnComponent
  ],
  providers: [PerformanceBreakdownStore, TqCurrencyPipe],
  templateUrl: './performance-breakdown.component.html',
  styleUrl: './performance-breakdown.component.scss',
})
export class PerformanceBreakdownComponent {
  readonly portfolioIds: InputSignal<number[]> = input.required();
  readonly securityIds: InputSignal<number[] | undefined> = input<number[] | undefined>();

  // without securityIds, the breakdown covers the whole portfolio selection, whose rates would leave out cash
  protected readonly showsRates: Signal<boolean> = computed((): boolean => this.securityIds() !== undefined);

  // one entry per row the loaded breakdown renders, true where that row is `--divided` from the one above, so the skeleton takes the
  // same height as the content it stands in for
  private readonly amountSkeletonRows: readonly boolean[] = [false, false, false, false, false, true, false, true, false];
  private readonly rateSkeletonRows: readonly boolean[] = [true, false, false, false];

  protected readonly skeletonRows: Signal<readonly boolean[]> = computed((): readonly boolean[] =>
    this.showsRates() ? [...this.amountSkeletonRows, ...this.rateSkeletonRows] : this.amountSkeletonRows
  );

  protected readonly performanceBreakdownStore: ReadablePerformanceBreakdownStore = inject(PerformanceBreakdownStore);
  protected readonly hideAbsoluteValues: Signal<boolean> = inject(Store<AppState>).selectSignal(hideAbsoluteValues);

  constructor() {
    this.performanceBreakdownStore.load(computed((): LoadPerformanceBreakdownArgs => ({
      portfolioIds: this.portfolioIds(),
      securityIds: this.securityIds()
    })));
  }
}
