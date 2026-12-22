import {Action, Store} from '@ngrx/store';
import {AppState} from '../../app.state';
import {Actions, ofType} from '@ngrx/effects';
import {DividendApi, Dividends} from '../../../gen/api/portfolio-dividend';
import {catchError, forkJoin, map, Observable, of, switchMap} from 'rxjs';
import {ActionsTriggeringPortfolioDataReload, PortfolioActions} from '../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';
import {includeSpecialDividends, selectedPortfolioIds} from '../portfolio.selector';
import {PortfolioComposition, PortfolioPositionApi} from '../../../gen/api/portfolio-position';
import {Income, IncomeType, PortfolioReturnsIncomeApi} from '../../../gen/api/portfolio-returns';

export type LoadDividendsPositionsEffectArgs = {
  actions$: Actions
  portfolioReturnsIncomeApi: PortfolioReturnsIncomeApi
  portfolioPositionApi: PortfolioPositionApi
  dividendApi: DividendApi
  store: Store<AppState>
}

type DividendsPositions = {
  portfolioIds: number[]
  dividends: Dividends | null
  positions: PortfolioComposition | null
};

type DividendsPositionsIncome = DividendsPositions & {
  income: Income[]
};

export function loadDividendsPositions(effectArgs: LoadDividendsPositionsEffectArgs): Observable<Action> {
  const {actions$, portfolioReturnsIncomeApi, portfolioPositionApi, dividendApi, store} = effectArgs;
  return actions$.pipe(
    ofType(...ActionsTriggeringPortfolioDataReload),
    concatLatestFrom((): [Observable<number[]>, Observable<boolean>] => [
      store.select(selectedPortfolioIds),
      store.select(includeSpecialDividends)
    ]),
    switchMap(([, portfolioIds, includeSpecialDividends]: [unknown, number[], boolean]): Observable<DividendsPositions> => {
      const dividends: Observable<Dividends | null> = dividendApi.getDividends(portfolioIds, includeSpecialDividends).pipe(
        map((dividends: Dividends): Dividends => dividends),
        catchError((_error: unknown): Observable<null> => of(null))
      );

      const positions: Observable<PortfolioComposition | null> = portfolioPositionApi.getPortfolioPositions(portfolioIds).pipe(
        map((portfolioComposition: PortfolioComposition): PortfolioComposition => portfolioComposition),
        catchError((_error: unknown): Observable<null> => of(null))
      );

      return forkJoin([dividends, positions]).pipe(
        map(([dividends, positions]): DividendsPositions => {
          return {
            portfolioIds,
            dividends,
            positions
          } satisfies DividendsPositions
        }),
        catchError((): Observable<DividendsPositions> => of({
          portfolioIds,
          dividends: null,
          positions: null
        }))
      );
    }),
    switchMap((v: DividendsPositions): Observable<DividendsPositionsIncome> => {
      if (v.positions == null) {
        return of({
          ...v,
          income: []
        } satisfies DividendsPositionsIncome);
      }

      const securityIds: number[] = [];
      for (const position of v.positions.positions) {
        securityIds.push(...position.securityIds);
      }
      const income$: Observable<Income[]> =
        portfolioReturnsIncomeApi.getIncome(v.portfolioIds, securityIds, [IncomeType.DIVIDEND, IncomeType.OTHER]);
      return income$.pipe(
        map((income: Income[]): DividendsPositionsIncome => {
          return {
            portfolioIds: v.portfolioIds,
            dividends: v.dividends,
            positions: v.positions,
            income
          }
        }),
        catchError((): Observable<DividendsPositionsIncome> => of({
          ...v,
          income: []
        }))
      );
    }),
    switchMap((v: DividendsPositionsIncome): Observable<Action> => {
      return of(PortfolioActions.loadDividendsPositionsSuccess({
        dividends: v.dividends,
        positions: v.positions,
        income: v.income
      }));
    })
  );
}
