import {beforeEach, describe, expect, it} from '@jest/globals';
import {getState, signalState, SignalState} from '@ngrx/signals';
import {map} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {initialState, ThirdPartyAppsState} from '../third-party-apps.store';
import {countDownPipe} from './count-down';

describe('countDownPipe', (): void => {
  let scheduler: TestScheduler;
  let store: SignalState<ThirdPartyAppsState>;
  let marbles: string;
  let values: Record<string, string | null>;

  function expectStates(expectedMarbles: string, expectedValues: Record<string, ThirdPartyAppsState>): void {
    scheduler.run(({hot, expectObservable}: RunHelpers): void => {
      const states$ = hot<string | null>(marbles, values).pipe(
        countDownPipe(store),
        map((): ThirdPartyAppsState => getState(store))
      );
      // `!` unsubscribes after 2500 ms of virtual time, between the third and the fourth tick. The timer never completes, so the scheduler
      // would run forever without it.
      expectObservable(states$, '2500ms !').toBe(expectedMarbles, expectedValues);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });
    store = signalState<ThirdPartyAppsState>({...initialState});

    // the virtual time starts at the epoch
    marbles = 'a';
    values = {
      a: '1970-01-01T00:02:00Z',
      b: '1970-01-01T00:00:01Z',
      n: null
    };
  });

  it('updates the remaining seconds every second', (): void => {
    expectStates('a 999ms b 999ms c', {
      a: {remainingSeconds: 120},
      b: {remainingSeconds: 119},
      c: {remainingSeconds: 118}
    });
  });

  it('stays at zero when the point in time has passed', (): void => {
    marbles = 'b';

    expectStates('a 999ms b 999ms b', {
      a: {remainingSeconds: 1},
      b: {remainingSeconds: 0}
    });
  });

  it('removes the remaining seconds without a point in time', (): void => {
    marbles = 'a 499ms n';

    expectStates('a 499ms n', {
      a: {remainingSeconds: 120},
      n: {remainingSeconds: null}
    });
  });
});
