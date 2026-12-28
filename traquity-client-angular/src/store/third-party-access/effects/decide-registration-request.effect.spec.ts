import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {HttpErrorResponse} from '@angular/common/http';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Observable} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {Access, Area, RegistrationRequestDecision, RegistrationRequestDecisionType} from '../../../gen/api/third-party-access';
import {ThirdPartyAccessActions} from '../third-party-access.actions';
import {decideRegistrationRequest, DecideRegistrationRequestEffectArgs} from './decide-registration-request.effect';

type SetRegistrationRequestDecision = (requestId: number, registrationRequestDecision: RegistrationRequestDecision) => Observable<null>;
type MockedApi = DecideRegistrationRequestEffectArgs['thirdPartyAccessApi'];

describe('decideRegistrationRequest', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;
  let responseMarbles: string;
  let errorStatus: number;
  let setRegistrationRequestDecision: jest.Mock<SetRegistrationRequestDecision>;
  let effectArgs: Omit<DecideRegistrationRequestEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): void {
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      setRegistrationRequestDecision.mockReturnValue(cold(responseMarbles, {n: null}, new HttpErrorResponse({status: errorStatus})));
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      expectObservable(decideRegistrationRequest({actions$, ...effectArgs})).toBe(expectedMarbles, expectedValues);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-a';
    responseMarbles = '--(n|)';
    errorStatus = 500;

    // marble alphabet of the action stream: `a` accepts a request, `r` rejects one
    actionValues = {
      a: ThirdPartyAccessActions.decideRegistrationRequest({
        requestId: 7,
        registrationRequestDecision: {
          decision: RegistrationRequestDecisionType.ACCEPT,
          permissions: [
            {
              area: Area.PORTFOLIOS,
              access: Access.READ
            }
          ]
        }
      }),
      r: ThirdPartyAccessActions.decideRegistrationRequest({
        requestId: 7,
        registrationRequestDecision: {decision: RegistrationRequestDecisionType.REJECT}
      })
    };

    setRegistrationRequestDecision = jest.fn<SetRegistrationRequestDecision>();
    effectArgs = {
      thirdPartyAccessApi: {
        setRegistrationRequestDecision: setRegistrationRequestDecision as unknown as MockedApi['setRegistrationRequestDecision']
      }
    };
  });

  it('decides on the request', (): void => {
    expectEffect('---d', {
      d: ThirdPartyAccessActions.registrationRequestDecided({requestId: 7})
    });

    expect(setRegistrationRequestDecision.mock.calls).toEqual([[7, {
      decision: RegistrationRequestDecisionType.ACCEPT,
      permissions: [
        {
          area: Area.PORTFOLIOS,
          access: Access.READ
        }
      ]
    } satisfies RegistrationRequestDecision]]);
  });

  it('drops a second decision while the first is in flight', (): void => {
    actionMarbles = '-ar';

    expectEffect('---d', {
      d: ThirdPartyAccessActions.registrationRequestDecided({requestId: 7})
    });

    expect(setRegistrationRequestDecision).toHaveBeenCalledTimes(1);
  });

  it('fails with a message for a request that could not be accepted', (): void => {
    responseMarbles = '--#';

    expectEffect('---f', {
      f: ThirdPartyAccessActions.decideRegistrationRequestFailed({message: 'The registration request could not be accepted.'})
    });
  });

  it('fails with a message for a request that could not be rejected', (): void => {
    actionMarbles = '-r';
    responseMarbles = '--#';

    expectEffect('---f', {
      f: ThirdPartyAccessActions.decideRegistrationRequestFailed({message: 'The registration request could not be rejected.'})
    });
  });

  it('fails with a message for a request that no longer waits', (): void => {
    responseMarbles = '--#';
    errorStatus = 404;

    expectEffect('---f', {
      f: ThirdPartyAccessActions.decideRegistrationRequestFailed({message: 'The registration request has expired.'})
    });
  });
});
