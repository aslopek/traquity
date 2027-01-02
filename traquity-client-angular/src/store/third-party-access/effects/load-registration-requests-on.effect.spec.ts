import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Observable} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {RegistrationRequestRead} from '../../../gen/api/third-party-access';
import {registrationRequestReadFactory} from '../../../testing/registration-request-read.factory';
import {AppActions} from '../../app.actions';
import {ThirdPartyAccessActions} from '../third-party-access.actions';
import {loadRegistrationRequestsOn, LoadRegistrationRequestsOnEffectArgs} from './load-registration-requests-on.effect';

type GetRegistrationRequests = () => Observable<RegistrationRequestRead[]>;
type MockedApi = LoadRegistrationRequestsOnEffectArgs['thirdPartyAccessApi'];

describe('loadRegistrationRequestsOn', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;
  let responseMarbles: string;
  let getRegistrationRequests: jest.Mock<GetRegistrationRequests>;
  let effectArgs: Omit<LoadRegistrationRequestsOnEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): void {
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      getRegistrationRequests.mockReturnValue(cold(responseMarbles, {r: [registrationRequestReadFactory({id: 7})]}));
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      expectObservable(loadRegistrationRequestsOn({actions$, ...effectArgs})).toBe(expectedMarbles, expectedValues);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-c';
    responseMarbles = '--(r|)';

    // marble alphabet of the action stream: `i` initializes the app, `c` reports changed requests, `f` a failed decision
    actionValues = {
      i: AppActions.initialize(),
      c: ThirdPartyAccessActions.registrationRequestsChanged(),
      f: ThirdPartyAccessActions.decideRegistrationRequestFailed({message: 'The registration request has expired.'})
    };

    getRegistrationRequests = jest.fn<GetRegistrationRequests>();
    effectArgs = {
      thirdPartyAccessApi: {getRegistrationRequests: getRegistrationRequests as unknown as MockedApi['getRegistrationRequests']}
    };
  });

  it('loads the waiting requests on initialize, after a change and after a failed decision', (): void => {
    actionMarbles = '-i----c----f';

    expectEffect('---l----l----l', {
      l: ThirdPartyAccessActions.loadRegistrationRequestsDone({registrationRequests: [registrationRequestReadFactory({id: 7})]})
    });

    expect(getRegistrationRequests.mock.calls).toEqual([[], [], []]);
  });

  it('drops the response to an earlier change', (): void => {
    actionMarbles = '-cc';

    expectEffect('----l', {
      l: ThirdPartyAccessActions.loadRegistrationRequestsDone({registrationRequests: [registrationRequestReadFactory({id: 7})]})
    });
  });

  it('emits nothing for a failed request', (): void => {
    responseMarbles = '--#';

    expectEffect('');
  });
});
