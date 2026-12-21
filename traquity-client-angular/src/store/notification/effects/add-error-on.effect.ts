import {Actions, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {map, Observable} from 'rxjs';
import {SecurityActions, UpdateHistoricalSecurityPriceConfigFailedActionArgs} from '../../security/security.actions';
import {UpdateActions, UpdateDownloadFailedActionArgs} from '../../update/update.actions';
import {NotificationActions} from '../notification.actions';

export type AddErrorOnEffectArgs = {
  actions$: Actions
};

export function addErrorOn(effectArgs: AddErrorOnEffectArgs): Observable<Action> {
  const {actions$} = effectArgs;
  return actions$.pipe(
    ofType(
      UpdateActions.updateDownloadFailed,
      SecurityActions.updateHistoricalSecurityPriceConfigFailed
    ),
    map(({message}: UpdateDownloadFailedActionArgs | UpdateHistoricalSecurityPriceConfigFailedActionArgs): Action =>
      NotificationActions.addError({message}))
  );
}
