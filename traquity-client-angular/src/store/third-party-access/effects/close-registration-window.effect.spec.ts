import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Observable} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {ThirdPartyAccessActions} from '../third-party-access.actions';
import {closeRegistrationWindow, CloseRegistrationWindowEffectArgs} from './close-registration-window.effect';

type DeleteRegistrationWindow = () => Observable<null>;
type MockedApi = CloseRegistrationWindowEffectArgs['thirdPartyAccessApi'];

describe('closeRegistrationWindow', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let responseMarbles: string;
  let deleteRegistrationWindow: jest.Mock<DeleteRegistrationWindow>;
  let effectArgs: Omit<CloseRegistrationWindowEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): void {
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      deleteRegistrationWindow.mockReturnValue(cold(responseMarbles, {n: null}));
      const actions$: Actions = new Actions(hot<Action>('-c', actionValues));
      expectObservable(closeRegistrationWindow({actions$, ...effectArgs})).toBe(expectedMarbles, expectedValues);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    responseMarbles = '--(n|)';

    // marble alphabet of the action stream: `c` closes the registration window
    actionValues = {
      c: ThirdPartyAccessActions.closeRegistrationWindow()
    };

    deleteRegistrationWindow = jest.fn<DeleteRegistrationWindow>();
    effectArgs = {
      thirdPartyAccessApi: {deleteRegistrationWindow: deleteRegistrationWindow as unknown as MockedApi['deleteRegistrationWindow']}
    };
  });

  it('closes the registration window', (): void => {
    expectEffect('---c', {
      c: ThirdPartyAccessActions.registrationWindowClosed()
    });

    expect(deleteRegistrationWindow.mock.calls).toEqual([[]]);
  });

  it('fails with a message', (): void => {
    responseMarbles = '--#';

    expectEffect('---f', {
      f: ThirdPartyAccessActions.closeRegistrationWindowFailed({
        message: 'The registration window could not be closed.'
      })
    });
  });
});
