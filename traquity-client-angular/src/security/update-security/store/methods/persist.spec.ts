import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {getState, signalState, SignalState} from '@ngrx/signals';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../../../store/app.state';
import {DividendAnnouncementConfigApi} from '../../../../gen/api/notification/dividend-announcement';
import {SecurityActions} from '../../../../store/security/security.actions';
import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {initialState, UpdateSecurityState} from '../update-security.store';
import {persist} from './persist';
import {setUntouched} from './set-untouched';

jest.mock('./set-untouched', () => ({
  setUntouched: jest.fn()
}));

type MockedStore = Pick<Store<AppState>, 'dispatch'>;
type Dispatch = (action: Action) => void;
type SetUntouched = (signalStore: WritableSignalStore<UpdateSecurityState>) => void;

describe('persist', (): void => {
  let store: SignalState<UpdateSecurityState>;
  let dispatch: jest.Mock<Dispatch>;
  let globalStore: Store<AppState>;
  let dividendAnnouncementConfigApi: DividendAnnouncementConfigApi;
  let setUntouchedMock: jest.Mock<SetUntouched>;

  beforeEach((): void => {
    store = signalState<UpdateSecurityState>({...initialState});
    dispatch = jest.fn<Dispatch>();

    globalStore = {
      dispatch: dispatch as unknown as MockedStore['dispatch']
    } satisfies MockedStore as unknown as Store<AppState>;

    dividendAnnouncementConfigApi = {} as DividendAnnouncementConfigApi;
    setUntouchedMock = setUntouched as jest.Mock<SetUntouched>;
    setUntouchedMock.mockReset();
  });

  it('saves nothing without a security', (): void => {
    persist(store, globalStore, dividendAnnouncementConfigApi);

    expect(dispatch).not.toHaveBeenCalled();
    expect(setUntouchedMock).not.toHaveBeenCalled();
  });

  describe('with a changed historical price config of a security', (): void => {
    beforeEach((): void => {
      store = signalState<UpdateSecurityState>({
        ...initialState,
        securityId: 1,
        historicalSecurityPriceConfig: {
          dataSourceId: 2,
          externalSecurityId: 'MSFT.US',
          isActive: true
        },
        historicalSecurityPriceConfigTouched: true
      });
    });

    it('saves the config and keeps the existing prices', (): void => {
      persist(store, globalStore, dividendAnnouncementConfigApi);

      expect(dispatch).toHaveBeenCalledTimes(1);
      expect(dispatch).toHaveBeenCalledWith(SecurityActions.updateHistoricalSecurityPriceConfig({
        securityId: 1,
        historicalSecurityPriceConfig: {
          dataSourceId: 2,
          externalSecurityId: 'MSFT.US',
          isActive: true
        },
        removeExistingPrices: false
      }));
      expect(setUntouchedMock).toHaveBeenCalledTimes(1);
      expect(setUntouchedMock).toHaveBeenCalledWith(store);
    });

    it('saves the config and removes the existing prices', (): void => {
      store = signalState<UpdateSecurityState>({
        ...getState(store),
        removeExistingPrices: true
      });

      persist(store, globalStore, dividendAnnouncementConfigApi);

      expect(dispatch).toHaveBeenCalledTimes(1);
      expect(dispatch).toHaveBeenCalledWith(SecurityActions.updateHistoricalSecurityPriceConfig({
        securityId: 1,
        historicalSecurityPriceConfig: {
          dataSourceId: 2,
          externalSecurityId: 'MSFT.US',
          isActive: true
        },
        removeExistingPrices: true
      }));
      expect(setUntouchedMock).toHaveBeenCalledTimes(1);
      expect(setUntouchedMock).toHaveBeenCalledWith(store);
    });
  });
});
