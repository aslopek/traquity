import {Actions, ofType} from '@ngrx/effects';
import {map, Observable} from 'rxjs';
import {Action} from '@ngrx/store';
import {PortfolioActions} from '../portfolio.actions';
import {selectedPortfolioIds} from '../portfolio-config-keys';

export type DeletePortfolioSuccessEffectArgs = {
  actions$: Actions
};

export function deletePortfolioSuccess(effectArgs: DeletePortfolioSuccessEffectArgs): Observable<Action> {
  const {actions$} = effectArgs;
  return actions$.pipe(
    ofType(PortfolioActions.deletePortfolioSuccess),
    map(() => PortfolioActions.syncPortfolioConfig({
      portfolioConfigKeys: [selectedPortfolioIds]
    }))
  );
}
