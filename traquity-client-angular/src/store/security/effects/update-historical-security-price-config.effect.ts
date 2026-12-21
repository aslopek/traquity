import {
  HistoricalSecurityPriceConfigApi,
  HistoricalSecurityPriceConfigRead,
  HistoricalSecurityPriceConfigUpdate
} from '../../../gen/api/historical-security-price';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../app.state';
import {SecurityActions, UpdateHistoricalSecurityPriceConfigActionArgs} from '../security.actions';
import {getHistoricalSecurityPriceConfig} from '../security.selector';
import {catchError, concatMap, first, map, Observable, of} from 'rxjs';
import {Actions, ofType} from '@ngrx/effects';

export type UpdateHistoricalSecurityPriceConfigEffectArgs = {
  store: Store<AppState>
  historicalSecurityPriceConfigApi: HistoricalSecurityPriceConfigApi
};

export function updateHistoricalSecurityPriceConfigEffect(actions$: Actions,
                                                          effectArgs: UpdateHistoricalSecurityPriceConfigEffectArgs): Observable<Action> {
  const {
    store,
    historicalSecurityPriceConfigApi
  } = effectArgs;

  return actions$.pipe(
    ofType(SecurityActions.updateHistoricalSecurityPriceConfig),
    // the store is read inside concatMap: a queued save has to see the config that the save before it stored, not the one known when it
    // was queued
    concatMap((actionArgs: UpdateHistoricalSecurityPriceConfigActionArgs): Observable<Action> => {
      const {securityId} = actionArgs;

      return store.select(getHistoricalSecurityPriceConfig(securityId)).pipe(
        first(),
        concatMap((storedConfig: HistoricalSecurityPriceConfigRead | null): Observable<HistoricalSecurityPriceConfigRead> =>
          save(historicalSecurityPriceConfigApi, actionArgs, storedConfig)
        ),
        map((savedConfig: HistoricalSecurityPriceConfigRead): Action => SecurityActions.updateHistoricalSecurityPriceConfigDone({
          securityId,
          historicalSecurityPriceConfig: savedConfig
        })),
        catchError((): Observable<Action> => of(SecurityActions.updateHistoricalSecurityPriceConfigFailed({
          message: 'The historical price configuration could not be saved.'
        })))
      );
    })
  );
}

function save(historicalSecurityPriceConfigApi: HistoricalSecurityPriceConfigApi,
              actionArgs: UpdateHistoricalSecurityPriceConfigActionArgs,
              storedConfig: HistoricalSecurityPriceConfigRead | null): Observable<HistoricalSecurityPriceConfigRead> {
  const {
    securityId,
    historicalSecurityPriceConfig,
    removeExistingPrices
  } = actionArgs;

  if (storedConfig === null) {
    return historicalSecurityPriceConfigApi.createHistoricalSecurityPriceConfig(securityId, historicalSecurityPriceConfig);
  }

  const update: HistoricalSecurityPriceConfigUpdate = {
    ...historicalSecurityPriceConfig,
    version: storedConfig.version
  };

  return historicalSecurityPriceConfigApi.updateHistoricalSecurityPriceConfig(securityId, update, removeExistingPrices);
}
