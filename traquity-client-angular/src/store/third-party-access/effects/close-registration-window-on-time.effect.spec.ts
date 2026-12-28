import {beforeEach, describe, expect, it} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {ThirdPartyAccessActions} from '../third-party-access.actions';
import {closeRegistrationWindowOnTime} from './close-registration-window-on-time.effect';

describe('closeRegistrationWindowOnTime', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): void {
    scheduler.run(({hot, expectObservable}: RunHelpers): void => {
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      expectObservable(closeRegistrationWindowOnTime({actions$})).toBe(expectedMarbles, expectedValues);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-a';

    // marble alphabet of the action stream: `a` opens the registration window until frame 5, `b` until frame 9. The virtual time starts
    // at the epoch.
    actionValues = {
      a: ThirdPartyAccessActions.registrationWindowOpened({closesAt: '1970-01-01T00:00:00.005Z'}),
      b: ThirdPartyAccessActions.registrationWindowOpened({closesAt: '1970-01-01T00:00:00.009Z'})
    };
  });

  it('closes the registration window when its time is up', (): void => {
    expectEffect('-----c', {
      c: ThirdPartyAccessActions.registrationWindowClosed()
    });
  });

  it('closes a registration window that was opened again at its new time only', (): void => {
    actionMarbles = '-a-b';

    expectEffect('---------c', {
      c: ThirdPartyAccessActions.registrationWindowClosed()
    });
  });
});
