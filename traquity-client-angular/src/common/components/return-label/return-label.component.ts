import {Component, computed, inject, input, InputSignal, Signal} from '@angular/core';
import {Store} from '@ngrx/store';
import {hideAbsoluteValues} from '../../../store/app-config/app-config.selector';
import {TqCurrencyPipe} from '../../pipe/tq-currency.pipe';
import {TqPercentPipe} from '../../pipe/tq-percent.pipe';
import {AppState} from '../../../store/app.state';
import {MonetaryRatio} from '../../types/monetary-ratio';

@Component({
  selector: 'app-return-label',
  imports: [TqPercentPipe, TqCurrencyPipe],
  templateUrl: './return-label.component.html',
  styleUrl: './return-label.component.scss',
})
export class ReturnLabelComponent {
  readonly returnAbsolute: InputSignal<number> = input.required<number>();
  readonly returnRelative: InputSignal<MonetaryRatio> = input.required<MonetaryRatio>();
  readonly currency: InputSignal<string> = input.required<string>();

  private readonly appConfigStore: Store<AppState> = inject(Store);
  protected readonly hideAbsoluteValues: Signal<boolean> = this.appConfigStore.selectSignal(hideAbsoluteValues);

  protected readonly returnIsPositive: Signal<boolean> = computed((): boolean => this.returnAbsolute() >= 0);

  protected readonly returnAbsoluteStyle: Signal<string> = computed(
    (): string => `padding absolute-return ${this.returnIsPositive() ? 'return-positive' : 'return-negative'}`,
  );

  protected readonly returnRelativeStyle: Signal<string> = computed((): string => {
    const base: string = `padding ${this.returnIsPositive() ? 'return-positive' : 'return-negative'}`;
    return this.hideAbsoluteValues() ? `${base} absolute-return-hidden` : `${base} relative-return`;
  });
}
