import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Observable} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {HotObservable} from 'rxjs/internal/testing/HotObservable';
import {signalState, SignalState} from '@ngrx/signals';
import {Store} from '@ngrx/store';
import {AppState} from '../../../../store/app.state';
import {NotificationActions} from '../../../../store/notification/notification.actions';
import {PortfolioReturnsPositionApi, PositionReturns} from '../../../../gen/api/portfolio-returns';
import {positionReturnsFactory} from '../../../../testing/position-returns.factory';
import {initialState, ReturnsBreakdownState} from '../returns-breakdown.store';
import {loadReturnsBreakdownPipe, LoadReturnsBreakdownArgs} from './load-returns-breakdown';

type GetPositionReturns = (portfolioIds: number[], securityIds?: number[]) => Observable<PositionReturns>;
type MockedApi = Pick<PortfolioReturnsPositionApi, 'getPositionReturns'>;
type MockedStore = Pick<Store<AppState>, 'dispatch'>;

describe('loadReturnsBreakdownPipe', (): void => {
  let scheduler: TestScheduler;
  let store: SignalState<ReturnsBreakdownState>;
  let getPositionReturnsMock: jest.Mock<GetPositionReturns>;
  let api: MockedApi;
  let dispatchMock: jest.Mock<Store<AppState>['dispatch']>;
  let globalStore: MockedStore;
  let response: PositionReturns;
  let inputMarbles: string;
  let inputValues: Record<string, LoadReturnsBreakdownArgs>;
  let responseMarbles: string;
  let responseValues: Record<string, PositionReturns>;

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    store = signalState<ReturnsBreakdownState>({...initialState});

    getPositionReturnsMock = jest.fn<GetPositionReturns>();
    api = {getPositionReturns: getPositionReturnsMock as unknown as MockedApi['getPositionReturns']};

    dispatchMock = jest.fn() as jest.Mock<Store<AppState>['dispatch']>;
    globalStore = {dispatch: dispatchMock as unknown as MockedStore['dispatch']};

    response = positionReturnsFactory();

    inputMarbles = 'a';
    inputValues = {a: {portfolioIds: [1], securityIds: [2]}};
    responseMarbles = '---(v|)';
    responseValues = {v: response};
  });

  function run(): void {
    scheduler.run(({cold, hot}: RunHelpers): void => {
      getPositionReturnsMock.mockReturnValue(cold(responseMarbles, responseValues));
      const source$: HotObservable<LoadReturnsBreakdownArgs> = hot<LoadReturnsBreakdownArgs>(inputMarbles, inputValues);
      loadReturnsBreakdownPipe(store, api, globalStore as Store<AppState>)(source$).subscribe();
    });
  }

  it('requests the position returns for the given ids and stores the response', (): void => {
    run();

    expect(getPositionReturnsMock).toHaveBeenCalledTimes(1);
    expect(getPositionReturnsMock).toHaveBeenCalledWith([1], [2]);
    expect(store.returns()).toEqual(response);
    expect(store.loadFailed()).toBe(false);
  });

  it('patches loadFailed and dispatches exactly one error notification on failure', (): void => {
    responseMarbles = '---#';

    run();

    expect(store.returns()).toBeNull();
    expect(store.loadFailed()).toBe(true);
    expect(dispatchMock).toHaveBeenCalledTimes(1);
    expect(dispatchMock).toHaveBeenCalledWith(
      NotificationActions.addError({message: 'The performance breakdown could not be loaded'}));
  });

  it('drops an in-flight request once a newer one arrives', (): void => {
    const dropped: PositionReturns = positionReturnsFactory({costBasis: 1});
    const latest: PositionReturns = positionReturnsFactory({costBasis: 2});

    scheduler.run(({cold, hot}: RunHelpers): void => {
      getPositionReturnsMock
        .mockReturnValueOnce(cold('-----(v|)', {v: dropped}))
        .mockReturnValueOnce(cold('-(w|)', {w: latest}));

      const source$: HotObservable<LoadReturnsBreakdownArgs> = hot<LoadReturnsBreakdownArgs>('a-b', {
        a: {portfolioIds: [1], securityIds: [2]},
        b: {portfolioIds: [3], securityIds: undefined}
      });
      loadReturnsBreakdownPipe(store, api, globalStore as Store<AppState>)(source$).subscribe();
    });

    expect(getPositionReturnsMock.mock.calls).toEqual([
      [[1], [2]],
      [[3], undefined]
    ]);
    expect(store.returns()).toEqual(latest);
  });
});
