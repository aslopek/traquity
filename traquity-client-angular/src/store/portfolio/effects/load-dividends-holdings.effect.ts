import {Action, Store} from '@ngrx/store';
import {AppState} from '../../app.state';
import {Actions, ofType} from '@ngrx/effects';
import {DividendApi, Dividends} from '../../../gen/api/portfolio-dividend';
import {catchError, forkJoin, map, Observable, of, switchMap} from 'rxjs';
import {ActionsTriggeringPortfolioDataReload, PortfolioActions} from '../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';
import {includeSpecialDividends, selectedPortfolioIds} from '../portfolio.selector';
import {PortfolioComposition, PortfolioHoldingApi} from '../../../gen/api/portfolio-holding';
import {Income, IncomeType, PortfolioReturnsIncomeApi} from '../../../gen/api/portfolio-returns';

export type LoadDividendsHoldingsEffectArgs = {
  actions$: Actions
  portfolioReturnsIncomeApi: PortfolioReturnsIncomeApi
  portfolioHoldingApi: PortfolioHoldingApi
  dividendApi: DividendApi
  store: Store<AppState>
}

type DividendsHoldings = {
  portfolioIds: number[]
  dividends: Dividends | null
  holdings: PortfolioComposition | null
};

type DividendsHoldingsIncome = DividendsHoldings & {
  income: Income[]
};

export function loadDividendsHoldings(effectArgs: LoadDividendsHoldingsEffectArgs): Observable<Action> {
  const {actions$, portfolioReturnsIncomeApi, portfolioHoldingApi, dividendApi, store} = effectArgs;
  return actions$.pipe(
    ofType(...ActionsTriggeringPortfolioDataReload),
    concatLatestFrom((): [Observable<number[]>, Observable<boolean>] => [
      store.select(selectedPortfolioIds),
      store.select(includeSpecialDividends)
    ]),
    switchMap(([, portfolioIds, includeSpecialDividends]: [unknown, number[], boolean]): Observable<DividendsHoldings> => {
      const dividends: Observable<Dividends | null> = dividendApi.getDividends(portfolioIds, includeSpecialDividends).pipe(
        map((dividends: Dividends): Dividends => dividends),
        catchError((_error: unknown): Observable<null> => of(null))
      );

      const holdings: Observable<PortfolioComposition | null> = portfolioHoldingApi.getPortfolioHoldings(portfolioIds).pipe(
        map((portfolioComposition: PortfolioComposition): PortfolioComposition => portfolioComposition),
        catchError((_error: unknown): Observable<null> => of(null))
      );

      return forkJoin([dividends, holdings]).pipe(
        map(([dividends, holdings]): DividendsHoldings => {
          return {
            portfolioIds,
            dividends,
            holdings
          } satisfies DividendsHoldings
        }),
        catchError((): Observable<DividendsHoldings> => of({
          portfolioIds,
          dividends: null,
          holdings: null
        }))
      );
    }),
    switchMap((v: DividendsHoldings): Observable<DividendsHoldingsIncome> => {
      if (v.holdings == null) {
        return of({
          ...v,
          income: []
        } satisfies DividendsHoldingsIncome);
      }

      const securityIds: number[] = [];
      for (const holding of v.holdings.holdings) {
        securityIds.push(...holding.securityIds);
      }
      const income$: Observable<Income[]> =
        portfolioReturnsIncomeApi.getIncome(v.portfolioIds, securityIds, [IncomeType.DIVIDEND, IncomeType.OTHER]);
      return income$.pipe(
        map((income: Income[]): DividendsHoldingsIncome => {
          return {
            portfolioIds: v.portfolioIds,
            dividends: v.dividends,
            holdings: v.holdings,
            income
          }
        }),
        catchError((): Observable<DividendsHoldingsIncome> => of({
          ...v,
          income: []
        }))
      );
    }),
    switchMap((v: DividendsHoldingsIncome): Observable<Action> => {
      return of(PortfolioActions.loadDividendsHoldingsSuccess({
        dividends: v.dividends,
        holdings: v.holdings,
        income: v.income
      }));
    })
  );
}
