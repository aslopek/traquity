import {Actions, ofType} from '@ngrx/effects';
import {map, merge, Observable} from 'rxjs';
import {Action} from '@ngrx/store';
import {PortfolioActions} from '../portfolio.actions';
import {SecurityActions} from '../../security/security.actions';

export type ReloadPortfoliosOnEffectArgs = {
  actions$: Actions
};

/**
 * Listens for other domains' Done/Success actions whose changes affect the portfolio's derived data, so those domains never dispatch
 * PortfolioActions.reloadPortfolios() themselves. To add a trigger, add a branch to the `merge(...)` below that filters down to the new
 * action's success case - reloadPortfolios() itself takes no data, so no further normalization is needed.
 */
export function reloadPortfoliosOn(effectArgs: ReloadPortfoliosOnEffectArgs): Observable<Action> {
  const {actions$} = effectArgs;
  return merge(
    actions$.pipe(
      ofType(SecurityActions.updateHistoricalSecurityPriceConfigDone)
    )
  ).pipe(
    map((): Action => PortfolioActions.reloadPortfolios())
  );
}
