import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Observable} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {TraQuityMessage} from '../../../socket/traquity-message.type';
import {AppActions} from '../../app.actions';
import {ThirdPartyAccessActions} from '../third-party-access.actions';
import {watchRegistrationRequests, WatchRegistrationRequestsEffectArgs} from './watch-registration-requests.effect';

type Messages = () => Observable<TraQuityMessage>;

describe('watchRegistrationRequests', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let messageMarbles: string;
  let messageValues: Record<string, TraQuityMessage>;
  let messages: jest.Mock<Messages>;
  let effectArgs: Omit<WatchRegistrationRequestsEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): void {
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      messages.mockReturnValue(cold(messageMarbles, messageValues));
      const actions$: Actions = new Actions(hot<Action>('-i', actionValues));
      expectObservable(watchRegistrationRequests({actions$, ...effectArgs})).toBe(expectedMarbles, expectedValues);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    messageMarbles = '-r--r';
    messageValues = {
      r: {subject: 'registration-request'},
      o: {subject: 'other'} as unknown as TraQuityMessage
    };

    // marble alphabet of the action stream: `i` initializes the app
    actionValues = {
      i: AppActions.initialize()
    };

    messages = jest.fn<Messages>();
    effectArgs = {
      backendSocket: {messages}
    };
  });

  it('reports a change for every registration request message', (): void => {
    expectEffect('--c--c', {
      c: ThirdPartyAccessActions.registrationRequestsChanged()
    });
  });

  it('reports nothing for other messages', (): void => {
    messageMarbles = '-o';

    expectEffect('');
  });
});
