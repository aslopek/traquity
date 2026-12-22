import {Actions, ofType} from '@ngrx/effects';
import {ConfigApi} from '../../../../gen/api/configuration';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../../app.state';
import {catchError, map, Observable, of, switchMap} from 'rxjs';
import {PortfolioActions, SetSelectedHoldingViewActionArgs} from '../../portfolio.actions';
import {concatLatestFrom} from '@ngrx/operators';
import {HoldingView} from '../../portfolio.state';
import {selectedHoldingView} from '../../portfolio.selector';
import {clientId} from '../../../client-id';
import {holdingSelectedView} from '../../portfolio-config-keys';

export type SetSelectedHoldingViewEffectArgs = {
  actions$: Actions
  configApi: ConfigApi
  store: Store<AppState>
};

export function setSelectedHoldingView(effectArgs: SetSelectedHoldingViewEffectArgs): Observable<Action> {
  const {actions$, configApi, store} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.setSelectedHoldingView),
    concatLatestFrom((): Observable<HoldingView> => store.select(selectedHoldingView)),
    switchMap(([, selectedView]: [SetSelectedHoldingViewActionArgs, HoldingView]): Observable<Action> => {
      return configApi.setClientConfigValue(clientId, holdingSelectedView.key, `${selectedView}`).pipe(
        map(() => PortfolioActions.setSelectedHoldingViewDone({selectedView})),
        catchError(() => of(PortfolioActions.setSelectedHoldingViewDone({selectedView})))
      )
    })
  );
}
