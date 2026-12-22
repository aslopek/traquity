import {Actions, ofType} from '@ngrx/effects';
import {ConfigApi} from '../../../../gen/api/configuration';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../../app.state';
import {catchError, map, Observable, of, switchMap} from 'rxjs';
import {PortfolioActions, SetUsePositionBuyInValuesActionArgs} from '../../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';
import {usePositionBuyInValues} from '../../portfolio.selector';
import {clientId} from '../../../client-id';
import {positionUseBuyIn} from '../../portfolio-config-keys';

export type SetUsePositionBuyInValuesEffectArgs = {
  actions$: Actions
  configApi: ConfigApi
  store: Store<AppState>
};

export function setUsePositionBuyInValues(effectArgs: SetUsePositionBuyInValuesEffectArgs): Observable<Action> {
  const {actions$, configApi, store} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.setUsePositionBuyInValues),
    concatLatestFrom((): Observable<boolean> => store.select(usePositionBuyInValues)),
    switchMap(([, useBuyInValues]: [SetUsePositionBuyInValuesActionArgs, boolean]): Observable<Action> => {
      return configApi.setClientConfigValue(clientId, positionUseBuyIn.key, `${useBuyInValues}`).pipe(
        map(() => PortfolioActions.setUsePositionBuyInValuesDone({useBuyInValues})),
        catchError(() => of(PortfolioActions.setUsePositionBuyInValuesDone({useBuyInValues})))
      );
    })
  );
}
