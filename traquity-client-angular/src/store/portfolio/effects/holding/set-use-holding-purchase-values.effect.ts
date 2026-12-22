import {Actions, ofType} from '@ngrx/effects';
import {ConfigApi} from '../../../../gen/api/configuration';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../../app.state';
import {catchError, map, Observable, of, switchMap} from 'rxjs';
import {PortfolioActions, SetUseHoldingPurchaseValuesActionArgs} from '../../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';
import {useHoldingPurchaseValues} from '../../portfolio.selector';
import {clientId} from '../../../client-id';
import {holdingUsePurchaseValues} from '../../portfolio-config-keys';

export type SetUseHoldingPurchaseValuesEffectArgs = {
  actions$: Actions
  configApi: ConfigApi
  store: Store<AppState>
};

export function setUseHoldingPurchaseValues(effectArgs: SetUseHoldingPurchaseValuesEffectArgs): Observable<Action> {
  const {actions$, configApi, store} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.setUseHoldingPurchaseValues),
    concatLatestFrom((): Observable<boolean> => store.select(useHoldingPurchaseValues)),
    switchMap(([, usePurchaseValues]: [SetUseHoldingPurchaseValuesActionArgs, boolean]): Observable<Action> => {
      return configApi.setClientConfigValue(clientId, holdingUsePurchaseValues.key, `${usePurchaseValues}`).pipe(
        map(() => PortfolioActions.setUseHoldingPurchaseValuesDone({usePurchaseValues})),
        catchError(() => of(PortfolioActions.setUseHoldingPurchaseValuesDone({usePurchaseValues})))
      );
    })
  );
}
