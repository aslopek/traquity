import {catchError, map, Observable, of, switchMap} from 'rxjs';
import {Actions, ofType} from '@ngrx/effects';
import {ConfigApi} from '../../../gen/api/configuration';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../app.state';
import {PortfolioActions, TogglePortfolioSelectionActionArgs} from '../portfolio.actions';
import {clientId} from '../../client-id';
import {selectedPortfolioIds as selectedPortfolioIdsConfigKey} from '../portfolio-config-keys';
import {concatLatestFrom} from '@ngrx/operators';
import {selectedPortfolioIds} from '../portfolio.selector';

export type ChangePortfolioSelectionEffectArgs = {
  actions$: Actions
  configApi: ConfigApi
  store: Store<AppState>
};

export function togglePortfolioSelection(effectArgs: ChangePortfolioSelectionEffectArgs): Observable<Action> {
  const {actions$, configApi, store} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.togglePortfolioSelection),
    concatLatestFrom((): Observable<number[]> => store.select(selectedPortfolioIds)),
    switchMap(([, selectedPortfolioIdsInState]: [TogglePortfolioSelectionActionArgs, number[]]): Observable<Action> => {
      return configApi.setClientConfigValue(clientId, selectedPortfolioIdsConfigKey.key, JSON.stringify(selectedPortfolioIdsInState)).pipe(
        map(() => PortfolioActions.togglePortfolioSelectionDone()),
        catchError(() => of(PortfolioActions.togglePortfolioSelectionDone()))
      )
    })
  );
}
