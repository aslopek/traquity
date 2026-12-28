import {createReducer, on} from '@ngrx/store';
import {overwriteRegistrationRequests} from './reducers/overwrite-registration-requests.reducer';
import {overwriteRegistrationWindowClosesAt} from './reducers/overwrite-registration-window-closes-at.reducer';
import {overwriteThirdPartyApps} from './reducers/overwrite-third-party-apps.reducer';
import {removeRegistrationRequest} from './reducers/remove-registration-request.reducer';
import {ThirdPartyAccessActions} from './third-party-access.actions';
import {ThirdPartyAccessState} from './third-party-access.state';

export const initialState: ThirdPartyAccessState = {
  thirdPartyApps: [],
  registrationWindowClosesAt: null,
  registrationRequests: []
} as const;

export const thirdPartyAccessReducer = createReducer(
  initialState,

  on(ThirdPartyAccessActions.loadThirdPartyAppsDone, (state, {thirdPartyApps}) => overwriteThirdPartyApps(state, thirdPartyApps)),
  on(ThirdPartyAccessActions.registrationWindowOpened, (state, {closesAt}) => overwriteRegistrationWindowClosesAt(state, closesAt)),
  on(ThirdPartyAccessActions.registrationWindowClosed, (state) => overwriteRegistrationWindowClosesAt(state, null)),
  on(ThirdPartyAccessActions.loadRegistrationRequestsDone, (state, {registrationRequests}) =>
    overwriteRegistrationRequests(state, registrationRequests)),
  on(ThirdPartyAccessActions.registrationRequestDecided, (state, {requestId}) => removeRegistrationRequest(state, requestId))
);
