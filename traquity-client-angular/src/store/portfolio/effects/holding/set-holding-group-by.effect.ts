import {Actions, ofType} from '@ngrx/effects';
import {ConfigApi} from '../../../../gen/api/configuration';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../../app.state';
import {catchError, map, Observable, of, switchMap} from 'rxjs';
import {PortfolioActions, SetHoldingGroupByActionArgs} from '../../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';
import {HoldingGroupBy} from '../../holding-grouping/holding-group.type';
import {holdingGroupBy} from '../../portfolio.selector';
import {clientId} from '../../../client-id';
import {holdingGroupBy as holdingGroupByConfigKey} from '../../portfolio-config-keys';

export type SetHoldingGroupByEffectArgs = {
  actions$: Actions
  configApi: ConfigApi
  store: Store<AppState>
};

export function setHoldingGroupBy(effectArgs: SetHoldingGroupByEffectArgs): Observable<Action> {
  const {actions$, configApi, store} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.setHoldingGroupBy),
    concatLatestFrom((): Observable<HoldingGroupBy> => store.select(holdingGroupBy)),
    switchMap(([, groupBy]: [SetHoldingGroupByActionArgs, HoldingGroupBy]): Observable<Action> => {
      return configApi.setClientConfigValue(clientId, holdingGroupByConfigKey.key, `${groupBy}`).pipe(
        map(() => PortfolioActions.setHoldingGroupByDone({groupBy})),
        catchError(() => of(PortfolioActions.setHoldingGroupByDone({groupBy})))
      )
    })
  );
}
