import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Observable, tap} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {UpdateActions} from '../update.actions';
import {restartToUpdate, RestartToUpdateEffectArgs} from './restart-to-update.effect';

describe('restartToUpdate', (): void => {
  let scheduler: TestScheduler;
  let actionMarbles: string;
  let actionValues: Record<string, Action>;
  let restartToUpdateMock: jest.Mock<() => void>;
  let effectArgs: Omit<RestartToUpdateEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, unknown>): unknown[] {
    const emitted: unknown[] = [];
    scheduler.run(({hot, expectObservable}: RunHelpers): void => {
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      const effect$: Observable<unknown> = restartToUpdate({actions$, ...effectArgs});
      expectObservable(effect$.pipe(tap((value: unknown): number => emitted.push(value)))).toBe(expectedMarbles, expectedValues);
    });
    return emitted;
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-a';
    // marble alphabet of the action stream: `a` asks to restart to update
    actionValues = {
      a: UpdateActions.restartToUpdate()
    };
    restartToUpdateMock = jest.fn<() => void>();
    effectArgs = {updateBridgeService: {restartToUpdate: restartToUpdateMock}};
  });

  it('asks the bridge to restart to update', (): void => {
    const emitted: unknown[] = expectEffect('-r', {
      r: UpdateActions.restartToUpdate()
    });

    expect(emitted).toEqual([UpdateActions.restartToUpdate()]);
    expect(restartToUpdateMock).toHaveBeenCalledTimes(1);
    expect(restartToUpdateMock).toHaveBeenCalledWith();
  });
});
