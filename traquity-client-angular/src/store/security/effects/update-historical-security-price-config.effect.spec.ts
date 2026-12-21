import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {BehaviorSubject, Observable} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {Actions} from '@ngrx/effects';
import {Action, Store} from '@ngrx/store';
import {
  HistoricalSecurityPriceConfigApi,
  HistoricalSecurityPriceConfigCreate,
  HistoricalSecurityPriceConfigRead,
  HistoricalSecurityPriceConfigUpdate
} from '../../../gen/api/historical-security-price';
import {AppState} from '../../app.state';
import {historicalSecurityPriceConfigFactory} from '../../../testing/historical-security-price-config.factory';
import {SecurityActions} from '../security.actions';
import {
  updateHistoricalSecurityPriceConfigEffect,
  UpdateHistoricalSecurityPriceConfigEffectArgs
} from './update-historical-security-price-config.effect';

type MockedStore = Pick<Store<AppState>, 'select'>;
type MockedApi = Pick<HistoricalSecurityPriceConfigApi, 'createHistoricalSecurityPriceConfig' | 'updateHistoricalSecurityPriceConfig'>;
type CreateConfig = (securityId: number, create: HistoricalSecurityPriceConfigCreate) => Observable<HistoricalSecurityPriceConfigRead>;
type UpdateConfig = (securityId: number,
                     update: HistoricalSecurityPriceConfigUpdate,
                     removeExistingPrices?: boolean) => Observable<HistoricalSecurityPriceConfigRead>;

describe('updateHistoricalSecurityPriceConfigEffect', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;
  let responseMarbles: string;
  let storeChangeMarbles: string;
  let savedConfig: HistoricalSecurityPriceConfigRead;
  let configInStore: BehaviorSubject<HistoricalSecurityPriceConfigRead | null>;
  let configInStoreLater: HistoricalSecurityPriceConfigRead | null;
  let createConfigApi: jest.Mock<CreateConfig>;
  let updateConfigApi: jest.Mock<UpdateConfig>;
  let effectArgs: UpdateHistoricalSecurityPriceConfigEffectArgs;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): void {
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      createConfigApi.mockReturnValue(cold(responseMarbles, {s: savedConfig}));
      updateConfigApi.mockReturnValue(cold(responseMarbles, {s: savedConfig}));
      hot(storeChangeMarbles).subscribe((): void => configInStore.next(configInStoreLater));
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      const effect$: Observable<Action> = updateHistoricalSecurityPriceConfigEffect(actions$, effectArgs);
      expectObservable(effect$).toBe(expectedMarbles, expectedValues);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-a';
    responseMarbles = '--(s|)';
    storeChangeMarbles = '';

    savedConfig = historicalSecurityPriceConfigFactory({
      dataSourceId: 2,
      externalSecurityId: 'MSFT.US',
      version: 1
    });

    configInStore = new BehaviorSubject<HistoricalSecurityPriceConfigRead | null>(historicalSecurityPriceConfigFactory());
    configInStoreLater = null;

    const config: HistoricalSecurityPriceConfigCreate = {
      dataSourceId: 2,
      externalSecurityId: 'MSFT.US',
      isActive: true
    };

    // marble alphabet of the action stream: `a` keeps the existing prices, `b` removes them, both for the same security
    actionValues = {
      a: SecurityActions.updateHistoricalSecurityPriceConfig({
        securityId: 1,
        historicalSecurityPriceConfig: config,
        removeExistingPrices: false
      }),
      b: SecurityActions.updateHistoricalSecurityPriceConfig({
        securityId: 1,
        historicalSecurityPriceConfig: config,
        removeExistingPrices: true
      })
    };

    createConfigApi = jest.fn<CreateConfig>();
    updateConfigApi = jest.fn<UpdateConfig>();

    effectArgs = {
      historicalSecurityPriceConfigApi: {
        createHistoricalSecurityPriceConfig: createConfigApi as unknown as MockedApi['createHistoricalSecurityPriceConfig'],
        updateHistoricalSecurityPriceConfig: updateConfigApi as unknown as MockedApi['updateHistoricalSecurityPriceConfig']
      } satisfies MockedApi as unknown as HistoricalSecurityPriceConfigApi,

      store: {
        select: jest.fn((): Observable<unknown> => configInStore) as unknown as MockedStore['select']
      } satisfies MockedStore as Store<AppState>
    };
  });

  it('updates the stored config at its version and keeps the existing prices', (): void => {
    expectEffect('---s', {
      s: SecurityActions.updateHistoricalSecurityPriceConfigDone({
        securityId: 1,
        historicalSecurityPriceConfig: historicalSecurityPriceConfigFactory({
          dataSourceId: 2,
          externalSecurityId: 'MSFT.US',
          version: 1
        })
      })
    });

    expect(updateConfigApi).toHaveBeenCalledTimes(1);

    expect(updateConfigApi).toHaveBeenCalledWith(1, {
      dataSourceId: 2,
      externalSecurityId: 'MSFT.US',
      isActive: true,
      version: 0
    }, false); // keeps existing prices

    expect(createConfigApi).not.toHaveBeenCalled();
  });

  it('updates the stored config and removes the existing prices', (): void => {
    actionMarbles = '-b';

    expectEffect('---s', {
      s: SecurityActions.updateHistoricalSecurityPriceConfigDone({
        securityId: 1,
        historicalSecurityPriceConfig: historicalSecurityPriceConfigFactory({
          dataSourceId: 2,
          externalSecurityId: 'MSFT.US',
          version: 1
        })
      })
    });

    expect(updateConfigApi).toHaveBeenCalledTimes(1);

    expect(updateConfigApi).toHaveBeenCalledWith(1, {
      dataSourceId: 2,
      externalSecurityId: 'MSFT.US',
      isActive: true,
      version: 0
    }, true); // removes existing prices

    expect(createConfigApi).not.toHaveBeenCalled();
  });

  it('creates the config when the store has none for the security', (): void => {
    configInStore.next(null);

    expectEffect('---s', {
      s: SecurityActions.updateHistoricalSecurityPriceConfigDone({
        securityId: 1,
        historicalSecurityPriceConfig: historicalSecurityPriceConfigFactory({
          dataSourceId: 2,
          externalSecurityId: 'MSFT.US',
          version: 1
        })
      })
    });

    expect(createConfigApi).toHaveBeenCalledTimes(1);

    expect(createConfigApi).toHaveBeenCalledWith(1, {
      dataSourceId: 2,
      externalSecurityId: 'MSFT.US',
      isActive: true
    });

    expect(updateConfigApi).not.toHaveBeenCalled();
  });

  it('returns a failed action with a message when the save fails', (): void => {
    responseMarbles = '--#';

    expectEffect('---f', {
      f: SecurityActions.updateHistoricalSecurityPriceConfigFailed({message: 'The historical price configuration could not be saved.'})
    });
  });

  it('sends a queued save at the version stored once the save before it finished', (): void => {
    actionMarbles = '-a-b';
    responseMarbles = '---s-|';
    storeChangeMarbles = '-----v';
    configInStoreLater = historicalSecurityPriceConfigFactory({
      dataSourceId: 2,
      externalSecurityId: 'MSFT.US',
      version: 1
    });

    expectEffect('----s----s', {
      s: SecurityActions.updateHistoricalSecurityPriceConfigDone({
        securityId: 1,
        historicalSecurityPriceConfig: historicalSecurityPriceConfigFactory({
          dataSourceId: 2,
          externalSecurityId: 'MSFT.US',
          version: 1
        })
      })
    });

    expect(updateConfigApi.mock.calls).toEqual([
      [1, {dataSourceId: 2, externalSecurityId: 'MSFT.US', isActive: true, version: 0}, false], // marble a: removeExistingPrices = false
      [1, {dataSourceId: 2, externalSecurityId: 'MSFT.US', isActive: true, version: 1}, true]   // marble b: removeExistingPrices = true
    ]);
  });
});
