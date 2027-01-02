import {patchState} from '@ngrx/signals';
import {RxMethod, rxMethod} from '@ngrx/signals/rxjs-interop';
import {delay, Observable, pipe, tap} from 'rxjs';
import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {RegistrationPromptState} from '../registration-prompt.store';

const acceptDelayInMilliseconds: number = 3_000;

export function enableAccept(signalStore: WritableSignalStore<RegistrationPromptState>): RxMethod<void> {
  return rxMethod<void>(enableAcceptPipe(signalStore));
}

/**
 * Enables accepting three seconds after it is called. A click or key press meant for something else can therefore not accept a registration
 * request.
 *
 * @param signalStore the state of the prompt
 * @returns the operator that applies the delay
 */
export function enableAcceptPipe(signalStore: WritableSignalStore<RegistrationPromptState>):
  (source$: Observable<void>) => Observable<void> {
  return pipe(
    delay(acceptDelayInMilliseconds),
    tap((): void => patchState(signalStore, {acceptEnabled: true}))
  );
}
