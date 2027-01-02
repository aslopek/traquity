import {beforeEach, describe, expect, it} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Observable} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {SecurityActions} from '../../security/security.actions';
import {ThirdPartyAccessActions} from '../../third-party-access/third-party-access.actions';
import {UpdateActions} from '../../update/update.actions';
import {NotificationActions} from '../notification.actions';
import {addErrorOn} from './add-error-on.effect';

describe('addErrorOn', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): void {
    scheduler.run(({hot, expectObservable}: RunHelpers): void => {
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      const effect$: Observable<Action> = addErrorOn({actions$});
      expectObservable(effect$).toBe(expectedMarbles, expectedValues);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-f-c-o-s-d';

    actionValues = {
      f: UpdateActions.updateDownloadFailed({message: 'The download of TraQuity 1.6.0 failed.'}),
      c: SecurityActions.updateHistoricalSecurityPriceConfigFailed({message: 'The historical price configuration could not be saved.'}),
      o: ThirdPartyAccessActions.openRegistrationWindowFailed({message: 'The registration window could not be opened.'}),
      s: ThirdPartyAccessActions.closeRegistrationWindowFailed({message: 'The registration window could not be closed.'}),
      d: ThirdPartyAccessActions.decideRegistrationRequestFailed({message: 'The registration request could not be accepted.'})
    };
  });

  it('adds the message of a failure as an error', (): void => {
    expectEffect('-e-g-h-i-j', {
      e: NotificationActions.addError({message: 'The download of TraQuity 1.6.0 failed.'}),
      g: NotificationActions.addError({message: 'The historical price configuration could not be saved.'}),
      h: NotificationActions.addError({message: 'The registration window could not be opened.'}),
      i: NotificationActions.addError({message: 'The registration window could not be closed.'}),
      j: NotificationActions.addError({message: 'The registration request could not be accepted.'})
    });
  });
});
