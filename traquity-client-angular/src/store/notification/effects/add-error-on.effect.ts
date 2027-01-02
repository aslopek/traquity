import {Actions, ofType} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {map, Observable} from 'rxjs';
import {SecurityActions, UpdateHistoricalSecurityPriceConfigFailedActionArgs} from '../../security/security.actions';
import {ThirdPartyAccessActions, ThirdPartyAccessFailedActionArgs} from '../../third-party-access/third-party-access.actions';
import {UpdateActions, UpdateDownloadFailedActionArgs} from '../../update/update.actions';
import {NotificationActions} from '../notification.actions';

type AddErrorOnActionArgs =
  | ThirdPartyAccessFailedActionArgs
  | UpdateDownloadFailedActionArgs
  | UpdateHistoricalSecurityPriceConfigFailedActionArgs;

export type AddErrorOnEffectArgs = {
  actions$: Actions
};

export function addErrorOn(effectArgs: AddErrorOnEffectArgs): Observable<Action> {
  const {actions$} = effectArgs;
  return actions$.pipe(
    ofType(
      ThirdPartyAccessActions.openRegistrationWindowFailed,
      ThirdPartyAccessActions.closeRegistrationWindowFailed,
      ThirdPartyAccessActions.decideRegistrationRequestFailed,
      UpdateActions.updateDownloadFailed,
      SecurityActions.updateHistoricalSecurityPriceConfigFailed
    ),
    map(({message}: AddErrorOnActionArgs): Action => NotificationActions.addError({message}))
  );
}
