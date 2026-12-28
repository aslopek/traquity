import {createActionGroup, emptyProps, props} from '@ngrx/store';
import {RegistrationRequestDecision, RegistrationRequestRead, ThirdPartyAppRead} from '../../gen/api/third-party-access';

export type LoadThirdPartyAppsDoneActionArgs = {
  thirdPartyApps: ThirdPartyAppRead[]
};

export type RegistrationWindowOpenedActionArgs = {
  closesAt: string
};

export type LoadRegistrationRequestsDoneActionArgs = {
  registrationRequests: RegistrationRequestRead[]
};

export type DecideRegistrationRequestActionArgs = {
  requestId: number
  registrationRequestDecision: RegistrationRequestDecision
};

export type RegistrationRequestDecidedActionArgs = {
  requestId: number
};

export type ThirdPartyAccessFailedActionArgs = {
  message: string
};

export const ThirdPartyAccessActions = createActionGroup({
  source: 'ThirdPartyAccess',
  events: {
    'Load Third Party Apps Done': props<LoadThirdPartyAppsDoneActionArgs>(),
    'Open Registration Window': emptyProps(),
    'Registration Window Opened': props<RegistrationWindowOpenedActionArgs>(),
    'Open Registration Window Failed': props<ThirdPartyAccessFailedActionArgs>(),
    'Close Registration Window': emptyProps(),
    'Registration Window Closed': emptyProps(),
    'Close Registration Window Failed': props<ThirdPartyAccessFailedActionArgs>(),
    'Registration Requests Changed': emptyProps(),
    'Load Registration Requests Done': props<LoadRegistrationRequestsDoneActionArgs>(),
    'Decide Registration Request': props<DecideRegistrationRequestActionArgs>(),
    'Registration Request Decided': props<RegistrationRequestDecidedActionArgs>(),
    'Decide Registration Request Failed': props<ThirdPartyAccessFailedActionArgs>()
  }
});
