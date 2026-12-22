import {Actions, ofType} from '@ngrx/effects';
import {Action, Store} from '@ngrx/store';
import {concatLatestFrom} from '@ngrx/operators';
import {distinctUntilChanged, map, Observable} from 'rxjs';
import {AppState} from '../../app.state';
import {PortfolioActions} from '../portfolio.actions';
import {selectedPortfolioCurrency} from '../portfolio.selector';

export type TrackSelectedPortfolioCurrencyEffectArgs = {
  actions$: Actions
  store: Store<AppState>
};

/**
 * Announces changes to the currency of the selected portfolio(s).
 *
 * @param effectArgs the action stream and the store to read the currency from
 * @returns a `Selected Portfolio Currency Changed` action per announced currency
 */
export function trackSelectedPortfolioCurrency(effectArgs: TrackSelectedPortfolioCurrencyEffectArgs): Observable<Action> {
  const {actions$, store} = effectArgs;
  return actions$.pipe(
    ofType(
      PortfolioActions.setPortfoliosSlice,
      PortfolioActions.addPortfolioSuccess,
      PortfolioActions.deletePortfolioSuccess,
      PortfolioActions.togglePortfolioSelection
    ),
    concatLatestFrom((): Observable<string> => store.select(selectedPortfolioCurrency)),
    map(([, currency]: [Action, string]): string => currency),
    distinctUntilChanged(),
    map((currency: string): Action => PortfolioActions.selectedPortfolioCurrencyChanged({currency}))
  );
}
