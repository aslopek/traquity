import {Router} from '@angular/router';
import {patchState} from '@ngrx/signals';
import {Store} from '@ngrx/store';
import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {BackendStartOutcome} from '../../../../bridge/startup-bridge.type';
import {AppActions} from '../../../../store/app.actions';
import {AppState} from '../../../../store/app.state';
import {BackendTokenService} from '../../backend-token.service';
import {phaseAfterFailedStart, startupRouteFor} from '../routing/startup-route';
import {StartupComputed, StartupPhase, StartupStoreState} from '../startup.store';

/**
 * Applies the outcome of a backend start. A reachable outcome passes its token to `backendToken` and sets the fingerprint of its
 * certificate before it initializes the global store. It leaves the phase and the route unchanged. An unreachable outcome sets the phase
 * and `startFailed`. It navigates if the phase has a route.
 *
 * @param signalStore the startup state to update
 * @param router the router to navigate with
 * @param globalStore the store to initialize
 * @param backendToken the service that holds the token
 * @param outcome the outcome to apply
 */
export function applyStartOutcome(signalStore: WritableSignalStore<StartupStoreState, StartupComputed>,
                                  router: Pick<Router, 'navigate'>,
                                  globalStore: Store<AppState>,
                                  backendToken: Pick<BackendTokenService, 'set'>,
                                  outcome: BackendStartOutcome): void {
  if (outcome.reachable) {
    backendToken.set(outcome.token);
    patchState(signalStore, {certificateFingerprint: outcome.certificateFingerprint});
    globalStore.dispatch(AppActions.initialize());
    return;
  }

  const phase: StartupPhase = phaseAfterFailedStart(outcome.startedFrom, outcome.failure);
  patchState(signalStore, {phase, startFailed: true});

  const route: string | null = startupRouteFor(phase);
  if (route != null) {
    router.navigate([route]);
  }
}
