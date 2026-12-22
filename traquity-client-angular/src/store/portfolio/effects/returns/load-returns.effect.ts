import {Actions, ofType} from '@ngrx/effects';
import {PortfolioReturns, PortfolioReturnsApi} from '../../../../gen/api/portfolio-returns';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../../app.state';
import {catchError, map, Observable, of, switchMap} from 'rxjs';
import {ActionsTriggeringPerformanceDataReload, PortfolioActions} from '../../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';
import {selectedPortfolioIds} from '../../portfolio.selector';

export type LoadReturnsEffectArgs = {
  actions$: Actions
  portfolioReturnsApi: PortfolioReturnsApi
  store: Store<AppState>
};

export function loadReturns(effectArgs: LoadReturnsEffectArgs): Observable<Action> {
  const {actions$, portfolioReturnsApi, store} = effectArgs;
  return actions$.pipe(
    ofType(...ActionsTriggeringPerformanceDataReload),
    concatLatestFrom((): Observable<number[]> => store.select(selectedPortfolioIds)),
    switchMap(([, portfolioIds]: [unknown, number[]]): Observable<Action> => {
      return portfolioReturnsApi.getPortfolioReturns(portfolioIds).pipe(
        map((portfolioReturns: PortfolioReturns): Action => PortfolioActions.loadReturnsDone({portfolioReturns})),
        catchError((): Observable<Action> => of(PortfolioActions.loadReturnsDone({portfolioReturns: null})))
      );
    })
  );
}
