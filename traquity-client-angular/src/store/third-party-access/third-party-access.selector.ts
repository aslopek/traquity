import {createFeatureSelector, createSelector, MemoizedSelector} from '@ngrx/store';
import {RegistrationRequestRead, ThirdPartyAppRead} from '../../gen/api/third-party-access';
import {AppState, thirdPartyAccessSlice} from '../app.state';
import {getRegistrationWindowClosesAtSelector} from './selectors/get-registration-window-closes-at.selector';
import {getThirdPartyAppsSelector} from './selectors/get-third-party-apps.selector';
import {getWaitingRegistrationRequestSelector} from './selectors/get-waiting-registration-request.selector';
import {ThirdPartyAccessState} from './third-party-access.state';

const thirdPartyAccessSelector: MemoizedSelector<AppState, ThirdPartyAccessState>
  = createFeatureSelector<ThirdPartyAccessState>(thirdPartyAccessSlice);

export const getThirdPartyApps: MemoizedSelector<AppState, ThirdPartyAppRead[]>
  = createSelector(thirdPartyAccessSelector, getThirdPartyAppsSelector);

export const getRegistrationWindowClosesAt: MemoizedSelector<AppState, string | null>
  = createSelector(thirdPartyAccessSelector, getRegistrationWindowClosesAtSelector);

export const getWaitingRegistrationRequest: MemoizedSelector<AppState, RegistrationRequestRead | null>
  = createSelector(thirdPartyAccessSelector, getWaitingRegistrationRequestSelector);
