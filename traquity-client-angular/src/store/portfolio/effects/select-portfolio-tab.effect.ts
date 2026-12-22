import {Actions, ofType} from '@ngrx/effects';
import {ConfigApi} from '../../../gen/api/configuration';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../app.state';
import {PortfolioActions} from '../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';
import {selectedTab} from '../portfolio.selector';
import {catchError, map, Observable, of, switchMap} from 'rxjs';
import {clientId} from '../../client-id';
import {selectedTabIndex} from '../portfolio-config-keys';
import {PortfolioTab} from '../portfolio-tabs';

export type SelectPortfolioTabEffectArgs = {
  actions$: Actions
  configApi: ConfigApi
  store: Store<AppState>
}

export function selectPortfolioTab(effectArgs: SelectPortfolioTabEffectArgs): Observable<Action> {
  const {actions$, configApi, store} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.selectPortfolioTab),
    concatLatestFrom((): Observable<PortfolioTab> => store.select(selectedTab)),
    switchMap(([, selectedPortfolioTab]): Observable<Action> => {
      return configApi.setClientConfigValue(clientId, selectedTabIndex.key, `${selectedPortfolioTab.index}`).pipe(
        map(() => PortfolioActions.selectPortfolioTabDone()),
        catchError(() => of(PortfolioActions.selectPortfolioTabDone()))
      );
    })
  );
}
