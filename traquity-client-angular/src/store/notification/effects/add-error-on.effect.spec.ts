import {beforeEach, describe, expect, it} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Observable, tap} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {UpdateActions} from '../../update/update.actions';
import {NotificationActions} from '../notification.actions';
import {addErrorOn} from './add-error-on.effect';

describe('addErrorOn', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): Action[] {
    const emitted: Action[] = [];
    scheduler.run(({hot, expectObservable}: RunHelpers): void => {
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      const effect$: Observable<Action> = addErrorOn({actions$});
      expectObservable(effect$.pipe(tap((action: Action): number => emitted.push(action)))).toBe(expectedMarbles, expectedValues);
    });
    return emitted;
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-f';

    actionValues = {
      f: UpdateActions.updateDownloadFailed({message: 'The download of TraQuity 1.6.0 failed.'})
    };
  });

  it('adds the message of a failed update download as an error', (): void => {
    const emitted: Action[] = expectEffect('-e', {
      e: NotificationActions.addError({message: 'The download of TraQuity 1.6.0 failed.'})
    });

    expect(emitted).toEqual([NotificationActions.addError({message: 'The download of TraQuity 1.6.0 failed.'})]);
  });
});
