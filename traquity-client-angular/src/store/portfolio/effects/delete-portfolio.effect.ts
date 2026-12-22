import {PortfolioApi, PortfolioRead} from '../../../gen/api/portfolio';
import {Actions, ofType} from '@ngrx/effects';
import {catchError, map, Observable, of, switchMap} from 'rxjs';
import {Action, Store} from '@ngrx/store';
import {DeletePortfolioActionArgs, PortfolioActions} from '../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';
import {portfolios} from '../portfolio.selector';
import {AppState} from '../../app.state';

export type DeletePortfolioEffectArgs = {
  actions$: Actions
  portfolioApi: PortfolioApi
  store: Store<AppState>
}

export function deletePortfolio(effectArgs: DeletePortfolioEffectArgs): Observable<Action> {
  const {actions$, portfolioApi, store} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.deletePortfolio),
    concatLatestFrom((): Observable<PortfolioRead[]> => store.select(portfolios)),
    switchMap(([actionArgs, portfolios]: [DeletePortfolioActionArgs, PortfolioRead[]]): Observable<Action> => {
      const {portfolioId} = actionArgs;
      const portfolioExists: boolean = portfolios.findIndex((portfolio: PortfolioRead): boolean => portfolio.id === portfolioId) >= 0;

      if (portfolioExists) {
        return portfolioApi.deletePortfolio(portfolioId).pipe(
          map(() => PortfolioActions.deletePortfolioSuccess({portfolioId})),
          catchError(() => of(PortfolioActions.deletePortfolioError({portfolioId})))
        );
      }
      return of(PortfolioActions.deletePortfolioError({portfolioId}));
    })
  );
}
