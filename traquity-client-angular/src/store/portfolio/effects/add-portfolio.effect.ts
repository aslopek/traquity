import {Actions, ofType} from '@ngrx/effects';
import {PortfolioApi, PortfolioRead} from '../../../gen/api/portfolio';
import {catchError, concatMap, map, Observable, of} from 'rxjs';
import {Action} from '@ngrx/store';
import {AddPortfolioActionArgs, PortfolioActions} from '../portfolio.actions';

export type AddPortfolioEffectArgs = {
  actions$: Actions
  portfolioApi: PortfolioApi
};

export function addPortfolio(effectArgs: AddPortfolioEffectArgs): Observable<Action> {
  const {actions$, portfolioApi} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.addPortfolio),
    concatMap((actionArgs: AddPortfolioActionArgs): Observable<Action> => {
      const {portfolio} = actionArgs;
      return portfolioApi.createPortfolio(portfolio).pipe(
        map((result: PortfolioRead) => PortfolioActions.addPortfolioSuccess({
          portfolio: result
        })),
        catchError(() => of(PortfolioActions.addPortfolioError(actionArgs)))
      );
    })
  );
}
