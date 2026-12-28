import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Action, Store} from '@ngrx/store';
import {RegistrationRequestDecisionType} from '../../../../gen/api/third-party-access';
import {AppState} from '../../../../store/app.state';
import {ThirdPartyAccessActions} from '../../../../store/third-party-access/third-party-access.actions';
import {rejectRegistrationRequest} from './reject-registration-request';

type Dispatch = (action: Action) => void;

describe('rejectRegistrationRequest', (): void => {
  let dispatch: jest.Mock<Dispatch>;
  let globalStore: Pick<Store<AppState>, 'dispatch'>;

  beforeEach((): void => {
    dispatch = jest.fn<Dispatch>();
    globalStore = {dispatch: dispatch as unknown as Pick<Store<AppState>, 'dispatch'>['dispatch']};
  });

  it('rejects the request', (): void => {
    rejectRegistrationRequest(globalStore, 7);

    expect(dispatch.mock.calls).toEqual([[ThirdPartyAccessActions.decideRegistrationRequest({
      requestId: 7,
      registrationRequestDecision: {decision: RegistrationRequestDecisionType.REJECT}
    })]]);
  });
});
