import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {signal} from '@angular/core';
import {Action, Store} from '@ngrx/store';
import {HistoricalSecurityPriceConfigRead} from '../../../gen/api/historical-security-price';
import {AppState} from '../../../store/app.state';
import {SecurityActions} from '../../../store/security/security.actions';
import {getHistoricalSecurityPriceConfig} from '../../../store/security/security.selector';
import {historicalSecurityPriceConfigFactory} from '../../../testing/historical-security-price-config.factory';
import {resumePriceUpdates} from './resume-price-updates';

jest.mock('../../../store/security/security.selector', (): unknown => ({
  getHistoricalSecurityPriceConfig: jest.fn((securityId: number): string => `config of security ${securityId}`)
}));

type MockedStore = Pick<Store<AppState>, 'dispatch' | 'selectSignal'>;

describe('resumePriceUpdates', (): void => {
  let dispatch: jest.Mock<(action: Action) => void>;
  let selectSignal: jest.Mock<(selector: unknown) => unknown>;
  let configInStore: HistoricalSecurityPriceConfigRead | null;
  let globalStore: Store<AppState>;

  beforeEach((): void => {
    jest.mocked(getHistoricalSecurityPriceConfig).mockClear();

    configInStore = historicalSecurityPriceConfigFactory({
      securityId: 1,
      dataSourceId: 2,
      externalSecurityId: 'MSFT.US',
      isActive: false,
      version: 3
    });

    dispatch = jest.fn<(action: Action) => void>();
    selectSignal = jest.fn((): unknown => signal(configInStore));

    globalStore = {
      dispatch: dispatch as unknown as MockedStore['dispatch'],
      selectSignal: selectSignal as MockedStore['selectSignal']
    } satisfies MockedStore as unknown as Store<AppState>;
  });

  it('saves the stored config enabled, with its data source and external security ID, keeping the stored prices', (): void => {
    resumePriceUpdates(globalStore, 1);

    expect(jest.mocked(getHistoricalSecurityPriceConfig).mock.calls).toEqual([[1]]);
    expect(selectSignal.mock.calls).toEqual([['config of security 1']]);
    expect(dispatch.mock.calls).toEqual([[SecurityActions.updateHistoricalSecurityPriceConfig({
      securityId: 1,
      historicalSecurityPriceConfig: {
        dataSourceId: 2,
        externalSecurityId: 'MSFT.US',
        isActive: true
      },
      removeExistingPrices: false
    })]]);
  });

  it('saves nothing for a security without a config', (): void => {
    configInStore = null;

    resumePriceUpdates(globalStore, 1);

    expect(dispatch).not.toHaveBeenCalled();
  });

  it('saves nothing for an enabled config', (): void => {
    configInStore = historicalSecurityPriceConfigFactory({isActive: true});

    resumePriceUpdates(globalStore, 1);

    expect(dispatch).not.toHaveBeenCalled();
  });
});
