import {ReadableSignalStore, WritableSignalStore} from '../../../common/types/signal-store.type';
import {signalStore, withComputed, withMethods, withState} from '@ngrx/signals';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store/app.state';
import {inject, Signal} from '@angular/core';
import {RxMethod} from '@ngrx/signals/rxjs-interop';
import {PortfolioReturnsPositionApi, PositionReturns} from '../../../gen/api/portfolio-returns';
import {returnRelative} from './computed/return-relative';
import {loadReturnsBreakdown, LoadReturnsBreakdownArgs} from './effects/load-returns-breakdown';
import {MonetaryRatio} from '../../../common/types/monetary-ratio';

export type ReturnsBreakdownState = {
  returns: PositionReturns | null
  loadFailed: boolean
};

export type ReturnsBreakdownComputed = {
  returnRelative: Signal<MonetaryRatio | null>
};

export type ReturnsBreakdownMethods = {
  load: RxMethod<LoadReturnsBreakdownArgs>
};

export const initialState: ReturnsBreakdownState = {
  returns: null,
  loadFailed: false
} as const;

export type ReadableReturnsBreakdownStore =
  ReadableSignalStore<ReturnsBreakdownState, ReturnsBreakdownComputed, ReturnsBreakdownMethods>;

export const ReturnsBreakdownStore = signalStore(
  withState(initialState),
  withComputed((signalStore: ReadableSignalStore<ReturnsBreakdownState>): ReturnsBreakdownComputed => {
    return {
      returnRelative: returnRelative(signalStore)
    };
  }),
  withMethods((signalStore: WritableSignalStore<ReturnsBreakdownState, ReturnsBreakdownComputed>): ReturnsBreakdownMethods => {
    const api: PortfolioReturnsPositionApi = inject(PortfolioReturnsPositionApi);
    const globalStore: Store<AppState> = inject(Store);
    return {
      load: loadReturnsBreakdown(signalStore, api, globalStore)
    };
  })
);
