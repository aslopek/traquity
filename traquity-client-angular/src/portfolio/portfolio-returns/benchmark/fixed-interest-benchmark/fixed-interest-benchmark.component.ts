import {Component, computed, effect, EventEmitter, inject, input, InputSignal, Output, Signal, signal, WritableSignal} from '@angular/core';
import {CommonModule} from '@angular/common';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatInputModule} from '@angular/material/input';
import {MatSelectModule} from '@angular/material/select';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {MatRadioModule} from '@angular/material/radio';
import {FixedInterestBenchmark, FixedInterestBenchmarkMode} from '../../store/benchmark/benchmark.type';
import {FieldTree, form, max, min, required, SchemaPathTree,} from '@angular/forms/signals';
import {MatTooltip} from '@angular/material/tooltip';
import {PortfolioReturnsStore, ReadablePortfolioReturnsStore} from '../../store/portfolio-returns.store';
import {Store} from '@ngrx/store';
import {hideAbsoluteValues} from '../../../../store/app-config/app-config.selector';
import {RebasedPortfolioValue} from '../../store/computed/rebased-portfolio-value.type';

type BenchmarkFormModel = {
  interestPerYear: number | null;
  daysPerYear: 360 | 365;
  yieldInterval: 'monthly' | 'quarterly' | 'annually';
  initialInvestment: number | null;
  depositDay: number;
  isReinvestCashFlow: boolean;
  investmentAmount: number | null;
}

@Component({
  selector: 'app-fixed-interest-benchmark',
  standalone: true,
  imports: [
    CommonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatRadioModule,
    MatTooltip
  ],
  templateUrl: './fixed-interest-benchmark.component.html',
  styleUrls: ['./fixed-interest-benchmark.component.scss']
})
export class FixedInterestBenchmarkComponent {

  readonly mode: InputSignal<FixedInterestBenchmarkMode | undefined> = input<FixedInterestBenchmarkMode>();

  @Output()
  readonly benchmark: EventEmitter<FixedInterestBenchmark | null> = new EventEmitter<FixedInterestBenchmark | null>();

  protected readonly hideAbsoluteValues: Signal<boolean> = inject(Store).selectSignal(hideAbsoluteValues);

  protected readonly formModel: WritableSignal<BenchmarkFormModel> = signal<BenchmarkFormModel>({
    interestPerYear: 1,
    daysPerYear: 365,
    yieldInterval: 'quarterly',
    initialInvestment: null,
    depositDay: 1,
    isReinvestCashFlow: true,
    investmentAmount: 100
  });

  protected readonly form: FieldTree<BenchmarkFormModel> = form(this.formModel, (schemaPath: SchemaPathTree<BenchmarkFormModel>): void => {
      required(schemaPath.interestPerYear);
      min(schemaPath.interestPerYear, 0);

      required(schemaPath.daysPerYear);
      required(schemaPath.yieldInterval);

    if (this.mode() === 'fixedInterest.intervalBased') {
        required(schemaPath.depositDay);
        min(schemaPath.depositDay, 1);
        max(schemaPath.depositDay, 28);

        if (this.formModel().initialInvestment !== null) {
          min(schemaPath.initialInvestment, 0);
        }

        if (!this.formModel().isReinvestCashFlow) {
          required(schemaPath.investmentAmount);
          min(schemaPath.investmentAmount, 0);
        }
      }
    }
  );

  private readonly benchmarkObject: Signal<FixedInterestBenchmark | null> = computed<FixedInterestBenchmark | null>(() => {
    let valid: boolean = true;
    for (const [, field] of this.form) {
      valid = valid && field().valid();
    }
    if (!valid) {
      return null;
    }

    const current: BenchmarkFormModel = this.formModel();
    const baseConfig: Pick<FixedInterestBenchmark, 'type' | 'interestPerYear' | 'daysPerYear' | 'yieldInterval' | 'initialInvestment'> = {
      type: 'fixedInterest',
      interestPerYear: current.interestPerYear!,
      daysPerYear: current.daysPerYear,
      yieldInterval: current.yieldInterval,
      initialInvestment: current.initialInvestment ?? undefined,
    };

    if (this.mode() === 'fixedInterest.cashFlowBased') {
      return {
        ...baseConfig,
        mode: 'cashFlowBased'
      } satisfies FixedInterestBenchmark;
    } else {
      return {
        ...baseConfig,
        mode: 'intervalBased',
        depositInterval: 'monthly',
        depositDay: current.depositDay,
        investmentPerInterval: current.isReinvestCashFlow ? 'reinvestCashFlow' : (current.investmentAmount ?? 0),
      } satisfies FixedInterestBenchmark;
    }
  });

  private readonly portfolioReturnsStore: ReadablePortfolioReturnsStore = inject(PortfolioReturnsStore);
  private readonly portfolioValues: Signal<RebasedPortfolioValue[]> = this.portfolioReturnsStore.portfolioValues;

  constructor() {
    effect((): void => {
      this.benchmark.emit(this.benchmarkObject());
    });

    effect((): void => {
      this.updateFormValue('initialInvestment', this.portfolioValues()[0].valueAbsolute);
    });
  }

  protected updateFormValue<K extends keyof BenchmarkFormModel>(key: K, value: BenchmarkFormModel[K]): void {
    this.formModel.update(current => ({
      ...current,
      [key]: value
    }));
  }

  protected readonly parseFloat = parseFloat;
  protected readonly parseInt = parseInt;
}
