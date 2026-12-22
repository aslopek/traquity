import {Actions, ofType} from '@ngrx/effects';
import {ConfigApi} from '../../../gen/api/configuration';
import {catchError, forkJoin, map, Observable, of, switchMap} from 'rxjs';
import {Action, Store} from '@ngrx/store';
import {PortfolioActions, SyncPortfolioConfigActionArgs} from '../portfolio.actions';
import {AppState, portfolioSlice} from '../../app.state';
import {clientId} from '../../client-id';
import {concatLatestFrom} from '@ngrx/operators';
import {PortfolioState} from '../portfolio.state';

export type SynchronizePortfolioConfigEffectArgs = {
  actions$: Actions
  configApi: ConfigApi
  store: Store<AppState>
};

export function synchronizePortfolioConfig(effectArgs: SynchronizePortfolioConfigEffectArgs): Observable<Action> {
  const {actions$, configApi, store} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.syncPortfolioConfig),
    concatLatestFrom((): Observable<PortfolioState> => store.select((appState: AppState) => appState[portfolioSlice])),
    switchMap(([actionArgs, state]: [SyncPortfolioConfigActionArgs, PortfolioState]): Observable<Action> => {
      if (actionArgs.portfolioConfigKeys.length === 0) {
        return of(PortfolioActions.syncPortfolioConfigDone(actionArgs));
      }

      const requests: Observable<unknown>[] = [];
      for (const configKey of actionArgs.portfolioConfigKeys) {
        requests.push(configApi.setClientConfigValue(clientId, configKey.key, configKey.getCurrentValue(state)));
      }

      return forkJoin(requests).pipe(
        map(() => PortfolioActions.syncPortfolioConfigDone(actionArgs)),
        catchError(() => of(PortfolioActions.syncPortfolioConfigDone(actionArgs)))
      );
    })
  );
}
