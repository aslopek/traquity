import {RxMethod, rxMethod} from '@ngrx/signals/rxjs-interop';
import {catchError, EMPTY, map, Observable, pipe, switchMap, tap} from 'rxjs';
import {patchState} from '@ngrx/signals';
import {Store} from '@ngrx/store';
import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {AppState} from '../../../../store/app.state';
import {NotificationActions} from '../../../../store/notification/notification.actions';
import {PortfolioReturnsPositionApi, PositionReturns} from '../../../../gen/api/portfolio-returns';
import {initialState, ReturnsBreakdownState} from '../returns-breakdown.store';

export type LoadReturnsBreakdownArgs = {
  portfolioIds: number[]
  securityIds: number[] | undefined
};

export function loadReturnsBreakdown(signalStore: WritableSignalStore<ReturnsBreakdownState>,
                                     api: Pick<PortfolioReturnsPositionApi, 'getPositionReturns'>,
                                     globalStore: Store<AppState>): RxMethod<LoadReturnsBreakdownArgs> {
  return rxMethod<LoadReturnsBreakdownArgs>(loadReturnsBreakdownPipe(signalStore, api, globalStore));
}

export function loadReturnsBreakdownPipe(signalStore: WritableSignalStore<ReturnsBreakdownState>,
                                         api: Pick<PortfolioReturnsPositionApi, 'getPositionReturns'>,
                                         globalStore: Store<AppState>):
  (source$: Observable<LoadReturnsBreakdownArgs>) => Observable<void> {
  return pipe(
    tap((): void => patchState(signalStore, {...initialState})), // clear the state before a request
    switchMap((args: LoadReturnsBreakdownArgs): Observable<void> =>
      api.getPositionReturns(args.portfolioIds, args.securityIds).pipe(
        tap((returns: PositionReturns): void => patchState(signalStore, {returns, loadFailed: false})),
        map((): void => undefined),
        catchError((): Observable<void> => {
          patchState(signalStore, {returns: null, loadFailed: true});
          globalStore.dispatch(NotificationActions.addError({message: 'The performance breakdown could not be loaded'}));
          return EMPTY;
        })
      ))
  );
}
