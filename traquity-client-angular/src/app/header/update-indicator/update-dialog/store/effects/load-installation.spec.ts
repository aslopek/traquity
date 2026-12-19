import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {getState, signalState, SignalState} from '@ngrx/signals';
import {Observable} from 'rxjs';
import {HotObservable} from 'rxjs/internal/testing/HotObservable';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {UpdateBridgeService} from '../../../../../../bridge/update-bridge.service';
import {UpdateInstallation} from '../../../../../../bridge/update-bridge.type';
import {initialState, UpdateDialogState} from '../update-dialog.store';
import {loadInstallationPipe} from './load-installation';

type GetInstallation = () => Observable<UpdateInstallation | null>;

describe('loadInstallationPipe', (): void => {
  let scheduler: TestScheduler;
  let store: SignalState<UpdateDialogState>;
  let getInstallation: jest.Mock<GetInstallation>;
  let bridge: Pick<UpdateBridgeService, 'getInstallation'>;
  let responseMarbles: string;

  function run(): void {
    scheduler.run(({cold, hot}: RunHelpers): void => {
      getInstallation.mockReturnValue(cold(responseMarbles, {
        i: {
          appDirectory: 'C:\\Apps\\TraQuity',
          javaRuntimeExists: true,
          enoughSpace: false
        }
      }, new Error('The traquity bridge is not available')));
      const source$: HotObservable<void> = hot<void>('a', {a: undefined});
      loadInstallationPipe(store, bridge)(source$).subscribe();
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });
    store = signalState<UpdateDialogState>({...initialState});
    getInstallation = jest.fn<GetInstallation>();
    bridge = {getInstallation};
    responseMarbles = '--(i|)';
  });

  it('stores the installation the bridge has returned', (): void => {
    run();

    expect(getState(store)).toEqual({
      installation: {
        appDirectory: 'C:\\Apps\\TraQuity',
        javaRuntimeExists: true,
        enoughSpace: false
      },
      keepJavaRuntime: false
    });

    expect(getInstallation).toHaveBeenCalledTimes(1);
    expect(getInstallation).toHaveBeenCalledWith();
  });

  it('leaves the state as it is for a rejected call', (): void => {
    responseMarbles = '--#';

    run();

    expect(getState(store)).toEqual({
      installation: null,
      keepJavaRuntime: false
    });
  });
});
