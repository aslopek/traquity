import {Actions, ofType} from '@ngrx/effects';
import {DividendApi, Dividends} from '../../../../gen/api/portfolio-dividend';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../../app.state';
import {catchError, map, Observable, of, switchMap} from 'rxjs';
import {PortfolioActions, SetIncludeSpecialDividendsActionArgs} from '../../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';
import {includeSpecialDividends, selectedPortfolioIds} from '../../portfolio.selector';

export type LoadDividendsEffectArgs = {
  actions$: Actions
  dividendApi: DividendApi
  store: Store<AppState>
};

export function loadDividends(effectArgs: LoadDividendsEffectArgs): Observable<Action> {
  const {actions$, dividendApi, store} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.setIncludeSpecialDividendsDone),
    concatLatestFrom((): [Observable<number[]>, Observable<boolean>] => [
      store.select(selectedPortfolioIds),
      store.select(includeSpecialDividends)
    ]),
    switchMap(((
      [, portfolioIds, includeSpecialDividends]: [SetIncludeSpecialDividendsActionArgs, number[], boolean]
    ): Observable<Action> => {
      return dividendApi.getDividends(portfolioIds, includeSpecialDividends).pipe(
        map((dividends: Dividends) => PortfolioActions.loadDividendsPositionsSuccess({
          dividends
        })),
        catchError(() => of(PortfolioActions.loadDividendsPositionsSuccess({})))
      )
    }))
  );
}
