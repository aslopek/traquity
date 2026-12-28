import {inject, Injectable} from '@angular/core';
import {Actions, createEffect} from '@ngrx/effects';
import {ThirdPartyAccessApi} from '../../gen/api/third-party-access';
import {BackendSocketService} from '../../socket/backend-socket.service';
import {closeRegistrationWindowOnTime, CloseRegistrationWindowOnTimeEffectArgs} from './effects/close-registration-window-on-time.effect';
import {closeRegistrationWindow, CloseRegistrationWindowEffectArgs} from './effects/close-registration-window.effect';
import {decideRegistrationRequest, DecideRegistrationRequestEffectArgs} from './effects/decide-registration-request.effect';
import {loadRegistrationRequestsOn, LoadRegistrationRequestsOnEffectArgs} from './effects/load-registration-requests-on.effect';
import {loadThirdPartyAppsOn, LoadThirdPartyAppsOnEffectArgs} from './effects/load-third-party-apps-on.effect';
import {openRegistrationWindow, OpenRegistrationWindowEffectArgs} from './effects/open-registration-window.effect';
import {watchRegistrationRequests, WatchRegistrationRequestsEffectArgs} from './effects/watch-registration-requests.effect';

@Injectable()
export class ThirdPartyAccessEffects {

  private readonly actions$: Actions = inject(Actions);
  private readonly thirdPartyAccessApi: ThirdPartyAccessApi = inject(ThirdPartyAccessApi);
  private readonly backendSocket: BackendSocketService = inject(BackendSocketService);

  readonly loadThirdPartyAppsOn = createEffect(() => loadThirdPartyAppsOn({
    actions$: this.actions$,
    thirdPartyAccessApi: this.thirdPartyAccessApi
  } satisfies LoadThirdPartyAppsOnEffectArgs));

  readonly openRegistrationWindow = createEffect(() => openRegistrationWindow({
    actions$: this.actions$,
    thirdPartyAccessApi: this.thirdPartyAccessApi
  } satisfies OpenRegistrationWindowEffectArgs));

  readonly closeRegistrationWindow = createEffect(() => closeRegistrationWindow({
    actions$: this.actions$,
    thirdPartyAccessApi: this.thirdPartyAccessApi
  } satisfies CloseRegistrationWindowEffectArgs));

  readonly closeRegistrationWindowOnTime = createEffect(() => closeRegistrationWindowOnTime({
    actions$: this.actions$
  } satisfies CloseRegistrationWindowOnTimeEffectArgs));

  readonly watchRegistrationRequests = createEffect(() => watchRegistrationRequests({
    actions$: this.actions$,
    backendSocket: this.backendSocket
  } satisfies WatchRegistrationRequestsEffectArgs));

  readonly loadRegistrationRequestsOn = createEffect(() => loadRegistrationRequestsOn({
    actions$: this.actions$,
    thirdPartyAccessApi: this.thirdPartyAccessApi
  } satisfies LoadRegistrationRequestsOnEffectArgs));

  readonly decideRegistrationRequest = createEffect(() => decideRegistrationRequest({
    actions$: this.actions$,
    thirdPartyAccessApi: this.thirdPartyAccessApi
  } satisfies DecideRegistrationRequestEffectArgs));
}
