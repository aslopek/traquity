import {Actions, ofType} from '@ngrx/effects';
import {map, Observable} from 'rxjs';
import {PortfolioActions} from '../portfolio.actions';
import {selectedPortfolioIds, selectedTabIndex} from '../portfolio-config-keys';
import {Action} from '@ngrx/store';

export type AddPortfolioSuccessEffectArgs = {
  actions$: Actions
};

export function addPortfolioSuccess(effectArgs: AddPortfolioSuccessEffectArgs): Observable<Action> {
  const {actions$} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.addPortfolioSuccess),
    map(() => PortfolioActions.syncPortfolioConfig({
      portfolioConfigKeys: [
        selectedPortfolioIds,
        selectedTabIndex
      ]
    }))
  );
}