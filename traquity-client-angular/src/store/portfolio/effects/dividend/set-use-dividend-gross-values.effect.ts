import {Actions, ofType} from '@ngrx/effects';
import {ConfigApi} from '../../../../gen/api/configuration';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../../app.state';
import {catchError, map, Observable, of, switchMap} from 'rxjs';
import {dividendUseGrossValues as dividendUseGrossValuesConfigKey} from '../../portfolio-config-keys';
import {useDividendGrossValues as useDividendGrossValuesSelector} from '../../portfolio.selector';
import {clientId} from '../../../client-id';
import {PortfolioActions, SetUseDividendGrossValuesActionArgs} from '../../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';

export type UseDividendGrossValuesEffectArgs = {
  actions$: Actions
  configApi: ConfigApi
  store: Store<AppState>
};

export function setUseDividendGrossValues(effectArgs: UseDividendGrossValuesEffectArgs): Observable<Action> {
  const {actions$, configApi, store} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.setUseDividendGrossValues),
    concatLatestFrom((): Observable<boolean> => store.select(useDividendGrossValuesSelector)),
    switchMap(([, useGrossValues]: [SetUseDividendGrossValuesActionArgs, boolean]): Observable<Action> => {
      return configApi.setClientConfigValue(clientId, dividendUseGrossValuesConfigKey.key, `${useGrossValues}`).pipe(
        map(() => PortfolioActions.setUseDividendGrossValuesDone({useGrossValues})),
        catchError(() => of(PortfolioActions.setUseDividendGrossValuesDone({useGrossValues})))
      );
    })
  );
}
