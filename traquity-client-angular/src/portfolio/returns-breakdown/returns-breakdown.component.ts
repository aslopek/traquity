import {Component, computed, inject, input, InputSignal, Signal} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {Store} from '@ngrx/store';
import {AppState} from '../../store/app.state';
import {hideAbsoluteValues} from '../../store/app-config/app-config.selector';
import {ReturnLabelComponent} from '../../common/components/return-label/return-label.component';
import {ObfuscatedValueComponent} from '../../common/components/obfuscated-value/obfuscated-value.component';
import {TqCurrencyPipe} from '../../common/pipe/tq-currency.pipe';
import {TqDatePipe} from '../../common/pipe/tq-date.pipe';
import {CostBasisBreakdownPipe} from './cost-basis-breakdown.pipe';
import {RateOfReturnComponent} from './rate-of-return/rate-of-return.component';
import {LoadReturnsBreakdownArgs} from './store/effects/load-returns-breakdown';
import {ReadableReturnsBreakdownStore, ReturnsBreakdownStore} from './store/returns-breakdown.store';

@Component({
  selector: 'app-returns-breakdown',
  imports: [
    MatIconModule,
    MatTooltipModule,
    TqCurrencyPipe,
    TqDatePipe,
    ReturnLabelComponent,
    ObfuscatedValueComponent,
    CostBasisBreakdownPipe,
    RateOfReturnComponent
  ],
  providers: [ReturnsBreakdownStore, TqCurrencyPipe],
  templateUrl: './returns-breakdown.component.html',
  styleUrl: './returns-breakdown.component.scss',
})
export class ReturnsBreakdownComponent {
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

  protected readonly returnsBreakdownStore: ReadableReturnsBreakdownStore = inject(ReturnsBreakdownStore);
  protected readonly hideAbsoluteValues: Signal<boolean> = inject(Store<AppState>).selectSignal(hideAbsoluteValues);

  constructor() {
    this.returnsBreakdownStore.load(computed((): LoadReturnsBreakdownArgs => ({
      portfolioIds: this.portfolioIds(),
      securityIds: this.securityIds()
    })));
  }
}
