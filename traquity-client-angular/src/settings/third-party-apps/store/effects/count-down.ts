import {patchState} from '@ngrx/signals';
import {RxMethod, rxMethod} from '@ngrx/signals/rxjs-interop';
import {map, Observable, of, pipe, switchMap, tap, timer, Timestamp, timestamp} from 'rxjs';
import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {ThirdPartyAppsState} from '../third-party-apps.store';

export function countDown(signalStore: WritableSignalStore<ThirdPartyAppsState>): RxMethod<string | null> {
  return rxMethod<string | null>(countDownPipe(signalStore));
}

export function countDownPipe(signalStore: WritableSignalStore<ThirdPartyAppsState>):
  (closesAt$: Observable<string | null>) => Observable<number | null> {
  return pipe(
    switchMap((closesAt: string | null): Observable<number | null> => closesAt == null ? of(null) : secondsUntil(closesAt)),
    tap((remainingSeconds: number | null): void => patchState(signalStore, {remainingSeconds}))
  );
}

function secondsUntil(closesAt: string): Observable<number> {
  return timer(0, 1_000).pipe(
    timestamp(),
    map(({timestamp: now}: Timestamp<number>): number => Math.max(0, Math.round((Date.parse(closesAt) - now) / 1_000)))
  );
}
