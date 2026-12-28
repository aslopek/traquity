import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {signalState, SignalState} from '@ngrx/signals';
import {Action, Store} from '@ngrx/store';
import {Access, Area, RegistrationRequestDecisionType} from '../../../../gen/api/third-party-access';
import {AppState} from '../../../../store/app.state';
import {ThirdPartyAccessActions} from '../../../../store/third-party-access/third-party-access.actions';
import {initialState, RegistrationPromptState} from '../registration-prompt.store';
import {acceptRegistrationRequest} from './accept-registration-request';

type Dispatch = (action: Action) => void;

describe('acceptRegistrationRequest', (): void => {
  let store: SignalState<RegistrationPromptState>;
  let dispatch: jest.Mock<Dispatch>;
  let globalStore: Pick<Store<AppState>, 'dispatch'>;

  beforeEach((): void => {
    store = signalState<RegistrationPromptState>({
      ...initialState,
      accessByArea: {
        [Area.PORTFOLIOS]: Access.READ,
        [Area.OWN_SETTINGS]: Access.READ_WRITE
      }
    });
    dispatch = jest.fn<Dispatch>();
    globalStore = {dispatch: dispatch as unknown as Pick<Store<AppState>, 'dispatch'>['dispatch']};
  });

  it('accepts the request with the selected permissions', (): void => {
    acceptRegistrationRequest(store, globalStore, 7);

    expect(dispatch.mock.calls).toEqual([[ThirdPartyAccessActions.decideRegistrationRequest({
      requestId: 7,
      registrationRequestDecision: {
        decision: RegistrationRequestDecisionType.ACCEPT,
        permissions: [
          {area: Area.PORTFOLIOS, access: Access.READ},
          {area: Area.OWN_SETTINGS, access: Access.READ_WRITE}
        ]
      }
    })]]);
  });
});
