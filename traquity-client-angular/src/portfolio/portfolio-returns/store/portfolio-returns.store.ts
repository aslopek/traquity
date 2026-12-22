import {ReadableSignalStore, WritableSignalStore} from '../../../common/types/signal-store.type';
import {signalStore, withComputed, withHooks, withMethods, withState} from '@ngrx/signals';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store/app.state';
import {computed, inject, Signal} from '@angular/core';
import {DateRange} from '../../../common/types/date-range';
import {setDateRange} from './methods/set-date-range';
import {extendedInternalRateOfReturn} from './computed/extended-internal-rate-of-return';
import {portfolioValues, PortfolioValuesResult} from './computed/portfolio-values';
import {RebasedPortfolioValue} from './computed/rebased-portfolio-value.type';
import {PortfolioReturnsKpis, portfolioReturnsKpis} from './computed/portfolio-returns-kpis';
import {DateRanges, dateRanges} from './computed/date-ranges';
import {setShowInvestedCapital} from './methods/set-show-invested-capital';
import {setAddCashToValueAbsolute} from './methods/set-add-cash-to-value-absolute';
import {selectedPortfolioCurrency, selectedPortfolioIds} from '../../../store/portfolio/portfolio.selector';
import {HistoricalSecurityPrice, HistoricalSecurityPriceApi} from '../../../gen/api/historical-security-price';
import {loadBenchmarkPrices, LoadBenchmarkPricesArgs} from './effects/load-benchmark-prices';
import {loadTransactions, LoadTransactionsArgs} from './effects/load-transactions';
import {TransactionApi, TransactionRead} from '../../../gen/api/portfolio-transaction';
import {RxMethod} from '@ngrx/signals/rxjs-interop';
import {groupedTransaction, TransactionGroup} from './computed/grouped-transactions';
import {Benchmark, BenchmarkResult} from './benchmark/benchmark.type';
import {setBenchmark} from './methods/set-benchmark';
import {benchmarkResult} from './computed/benchmark-result';
import {benchmarkPricesArgs} from './computed/benchmark-prices-args';
import {BenchmarkOutcome, benchmarkOutcomes} from './computed/benchmark-outcomes';

export type PortfolioReturnsComputed = {
  benchmarkOutcomes: Signal<BenchmarkOutcome[]>
  benchmarkResult: Signal<BenchmarkResult | [BenchmarkResult, BenchmarkResult] | null>
  dateRanges: Signal<DateRanges>
  portfolioValues: Signal<RebasedPortfolioValue[]>
  extendedInternalRateOfReturn: Signal<number>
  filteredPortfolioValues: Signal<boolean>
  groupedTransactions: Signal<TransactionGroup[]>
  kpis: Signal<PortfolioReturnsKpis>
};

export type PortfolioReturnsMethods = {
  setAddCashToValueAbsolute: (addCashToValueAbsolute: boolean) => void
  setBenchmark: (benchmark: Benchmark | null) => void
  setDateRange: (dateRange: DateRange) => void
  setShowInvestedCapital: (showInvestedCapital: boolean) => void
};

export type PortfolioReturnsState = {
  addCashToValueAbsolute: boolean
  benchmark: Benchmark | null
  benchmarkPrices: HistoricalSecurityPrice[]
  dateRange: DateRange
  showInvestedCapital: boolean
  transactions: TransactionRead[]
};

const initialState: PortfolioReturnsState = {
  addCashToValueAbsolute: true,
  benchmark: null,
  benchmarkPrices: [],
  dateRange: 'max',
  showInvestedCapital: true,
  transactions: []
} as const;

export type ReadablePortfolioReturnsStore = ReadableSignalStore<PortfolioReturnsState, PortfolioReturnsComputed, PortfolioReturnsMethods>;

export const PortfolioReturnsStore = signalStore(
  withState(initialState),
  withComputed((signalStore: ReadableSignalStore<PortfolioReturnsState>): PortfolioReturnsComputed => {
    const globalStore: Store<AppState> = inject(Store);
    const portfolioValuesResult: Signal<PortfolioValuesResult> = portfolioValues(signalStore, globalStore);
    const portfolioValuesSignal: Signal<RebasedPortfolioValue[]> = computed((): RebasedPortfolioValue[] => portfolioValuesResult().values);
    const isRebasedSignal: Signal<boolean> = computed((): boolean => portfolioValuesResult().isRebased);
    const benchmarkResultSignal: Signal<BenchmarkResult | [BenchmarkResult, BenchmarkResult] | null> =
      benchmarkResult(signalStore, portfolioValuesSignal, globalStore);
    return {
      benchmarkOutcomes: benchmarkOutcomes(benchmarkResultSignal, portfolioValuesSignal, isRebasedSignal),
      benchmarkResult: benchmarkResultSignal,
      dateRanges: dateRanges(globalStore, portfolioValuesSignal),
      portfolioValues: portfolioValuesSignal,
      extendedInternalRateOfReturn: extendedInternalRateOfReturn(globalStore),
      filteredPortfolioValues: isRebasedSignal,
      groupedTransactions: groupedTransaction(signalStore),
      kpis: portfolioReturnsKpis(portfolioValuesSignal, isRebasedSignal)
    };
  }),
  withMethods((signalStore: WritableSignalStore<PortfolioReturnsState, PortfolioReturnsComputed>): PortfolioReturnsMethods => {
    return {
      setAddCashToValueAbsolute: (addCashToValueAbsolute: boolean): void => setAddCashToValueAbsolute(signalStore, addCashToValueAbsolute),
      setBenchmark: (benchmark: Benchmark | null): void => setBenchmark(signalStore, benchmark),
      setDateRange: (dateRange: DateRange): void => setDateRange(signalStore, dateRange),
      setShowInvestedCapital: (showInvestedCapital: boolean): void => setShowInvestedCapital(signalStore, showInvestedCapital)
    };
  }),
  withHooks({
    onInit(signalStore: WritableSignalStore<PortfolioReturnsState, PortfolioReturnsComputed>): void {
      const transactionApi: TransactionApi = inject(TransactionApi);
      const globalStore: Store<AppState> = inject(Store);
      const portfolioIds: Signal<number[]> = globalStore.selectSignal(selectedPortfolioIds);
      const portfolioValues: Signal<RebasedPortfolioValue[]> = signalStore.portfolioValues;
      const loadTransactionsFunction: RxMethod<LoadTransactionsArgs> = loadTransactions(signalStore, globalStore, transactionApi);
      loadTransactionsFunction(computed((): LoadTransactionsArgs => ({
        portfolioIds: portfolioIds(),
        portfolioValues: portfolioValues()
      })));

      const historicalSecurityPriceApi: HistoricalSecurityPriceApi = inject(HistoricalSecurityPriceApi);
      const portfolioCurrency: Signal<string> = globalStore.selectSignal(selectedPortfolioCurrency);
      const loadBenchmarkPricesFunction: RxMethod<LoadBenchmarkPricesArgs> =
        loadBenchmarkPrices(signalStore, globalStore, historicalSecurityPriceApi);
      loadBenchmarkPricesFunction(benchmarkPricesArgs(signalStore, portfolioCurrency));
    }
  })
);
