import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Observable} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {RegistrationWindow} from '../../../gen/api/third-party-access';
import {ThirdPartyAccessActions} from '../third-party-access.actions';
import {openRegistrationWindow, OpenRegistrationWindowEffectArgs} from './open-registration-window.effect';

type CreateRegistrationWindow = () => Observable<RegistrationWindow>;
type MockedApi = OpenRegistrationWindowEffectArgs['thirdPartyAccessApi'];

describe('openRegistrationWindow', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;
  let responseMarbles: string;
  let createRegistrationWindow: jest.Mock<CreateRegistrationWindow>;
  let effectArgs: Omit<OpenRegistrationWindowEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): void {
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      createRegistrationWindow.mockReturnValue(cold(responseMarbles, {w: {closesAt: '2026-12-20T10:02:00Z'}}));
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      expectObservable(openRegistrationWindow({actions$, ...effectArgs})).toBe(expectedMarbles, expectedValues);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-o';
    responseMarbles = '--(w|)';

    // marble alphabet of the action stream: `o` opens the registration window
    actionValues = {
      o: ThirdPartyAccessActions.openRegistrationWindow()
    };

    createRegistrationWindow = jest.fn<CreateRegistrationWindow>();
    effectArgs = {
      thirdPartyAccessApi: {createRegistrationWindow: createRegistrationWindow as unknown as MockedApi['createRegistrationWindow']}
    };
  });

  it('opens the registration window', (): void => {
    expectEffect('---w', {
      w: ThirdPartyAccessActions.registrationWindowOpened({closesAt: '2026-12-20T10:02:00Z'})
    });

    expect(createRegistrationWindow.mock.calls).toEqual([[]]);
  });

  it('drops a second opening while the first is in flight', (): void => {
    actionMarbles = '-oo';

    expectEffect('---w', {
      w: ThirdPartyAccessActions.registrationWindowOpened({closesAt: '2026-12-20T10:02:00Z'})
    });

    expect(createRegistrationWindow.mock.calls).toEqual([[]]);
  });

  it('fails with a message', (): void => {
    responseMarbles = '--#';

    expectEffect('---f', {
      f: ThirdPartyAccessActions.openRegistrationWindowFailed({message: 'The registration window could not be opened.'})
    });
  });
});
