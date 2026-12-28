import {beforeEach, describe, expect, it} from '@jest/globals';
import {getState, signalState, SignalState} from '@ngrx/signals';
import {Access, Area} from '../../../../gen/api/third-party-access';
import {initialState, RegistrationPromptState} from '../registration-prompt.store';
import {setPermission} from './set-permission';

describe('setPermission', (): void => {
  let store: SignalState<RegistrationPromptState>;

  beforeEach((): void => {
    store = signalState<RegistrationPromptState>({
      ...initialState,
      accessByArea: {
        [Area.PORTFOLIOS]: Access.READ,
        [Area.HOLDINGS]: Access.READ
      }
    });
  });

  it('sets the access of the area and keeps the others', (): void => {
    setPermission(store, Area.PORTFOLIOS, Access.READ_WRITE);

    expect(getState(store)).toStrictEqual({
      ...initialState,
      accessByArea: {
        [Area.PORTFOLIOS]: Access.READ_WRITE,
        [Area.HOLDINGS]: Access.READ
      }
    } satisfies RegistrationPromptState);
  });

  it('removes the area without an access and keeps the others', (): void => {
    setPermission(store, Area.PORTFOLIOS, null);

    expect(getState(store)).toStrictEqual({
      ...initialState,
      accessByArea: {[Area.HOLDINGS]: Access.READ}
    } satisfies RegistrationPromptState);
  });

  it('adds the area without an access and keeps the others', (): void => {
    setPermission(store, Area.OWN_SETTINGS, Access.READ);

    expect(getState(store)).toStrictEqual({
      ...initialState,
      accessByArea: {
        [Area.PORTFOLIOS]: Access.READ,
        [Area.HOLDINGS]: Access.READ,
        [Area.OWN_SETTINGS]: Access.READ
      }
    } satisfies RegistrationPromptState);
  });
});
