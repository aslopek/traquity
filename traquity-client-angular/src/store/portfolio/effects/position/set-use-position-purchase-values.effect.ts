import {Actions, ofType} from '@ngrx/effects';
import {ConfigApi} from '../../../../gen/api/configuration';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../../app.state';
import {catchError, map, Observable, of, switchMap} from 'rxjs';
import {PortfolioActions, SetUsePositionPurchaseValuesActionArgs} from '../../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';
import {usePositionPurchaseValues} from '../../portfolio.selector';
import {clientId} from '../../../client-id';
import {positionUsePurchaseValues} from '../../portfolio-config-keys';

export type SetUsePositionPurchaseValuesEffectArgs = {
  actions$: Actions
  configApi: ConfigApi
  store: Store<AppState>
};

export function setUsePositionPurchaseValues(effectArgs: SetUsePositionPurchaseValuesEffectArgs): Observable<Action> {
  const {actions$, configApi, store} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.setUsePositionPurchaseValues),
    concatLatestFrom((): Observable<boolean> => store.select(usePositionPurchaseValues)),
    switchMap(([, usePurchaseValues]: [SetUsePositionPurchaseValuesActionArgs, boolean]): Observable<Action> => {
      return configApi.setClientConfigValue(clientId, positionUsePurchaseValues.key, `${usePurchaseValues}`).pipe(
        map(() => PortfolioActions.setUsePositionPurchaseValuesDone({usePurchaseValues})),
        catchError(() => of(PortfolioActions.setUsePositionPurchaseValuesDone({usePurchaseValues})))
      );
    })
  );
}
