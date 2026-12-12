import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Observable, tap} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {AvailableUpdate} from '../../../bridge/update-bridge.type';
import {AppActions} from '../../app.actions';
import {UpdateActions} from '../update.actions';
import {loadAvailableUpdate, LoadAvailableUpdateEffectArgs} from './load-available-update.effect';

type GetAvailableUpdate = () => Observable<AvailableUpdate | null>;
type MockedUpdateBridgeService = {
  available: boolean
  getAvailableUpdate: GetAvailableUpdate
};

describe('loadAvailableUpdate', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;
  let responseMarbles: string;
  let availableUpdate: AvailableUpdate | null;
  let getAvailableUpdate: jest.Mock<GetAvailableUpdate>;
  let updateBridgeService: MockedUpdateBridgeService;
  let effectArgs: Omit<LoadAvailableUpdateEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): Action[] {
    const emitted: Action[] = [];
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      getAvailableUpdate.mockReturnValue(cold(responseMarbles, {v: availableUpdate}, new Error('GitHub is not reachable')));
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      const effect$: Observable<Action> = loadAvailableUpdate({actions$, ...effectArgs});
      expectObservable(effect$.pipe(tap((action: Action): number => emitted.push(action)))).toBe(expectedMarbles, expectedValues);
    });
    return emitted;
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-a';
    responseMarbles = '--(v|)';
    availableUpdate = {
      version: '1.6.0',
      notes: '## Added',
      archiveSizeBytes: 160000000,
      platform: 'win32',
      arch: 'x64'
    };

    // marble alphabet of the action stream: `a` initializes the app
    actionValues = {
      a: AppActions.initialize()
    };

    getAvailableUpdate = jest.fn<GetAvailableUpdate>();
    updateBridgeService = {
      available: true,
      getAvailableUpdate
    };
    effectArgs = {updateBridgeService};
  });

  it('loads the available update through the bridge', (): void => {
    const emitted: Action[] = expectEffect('---d', {
      d: UpdateActions.loadAvailableUpdateDone({
        availableUpdate: {
          version: '1.6.0',
          notes: '## Added',
          archiveSizeBytes: 160000000,
          platform: 'win32',
          arch: 'x64'
        }
      })
    });

    expect(emitted).toEqual([
      UpdateActions.loadAvailableUpdateDone({
        availableUpdate: {
          version: '1.6.0',
          notes: '## Added',
          archiveSizeBytes: 160000000,
          platform: 'win32',
          arch: 'x64'
        }
      })
    ]);

    expect(getAvailableUpdate).toHaveBeenCalledTimes(1);
    expect(getAvailableUpdate).toHaveBeenCalledWith();
  });

  it('loads no available update for the running version', (): void => {
    availableUpdate = null;

    const emitted: Action[] = expectEffect('---d', {
      d: UpdateActions.loadAvailableUpdateDone({availableUpdate: null})
    });

    expect(emitted).toEqual([UpdateActions.loadAvailableUpdateDone({availableUpdate: null})]);
  });

  it('emits nothing when the bridge call is rejected', (): void => {
    responseMarbles = '--#';

    const emitted: Action[] = expectEffect('');

    expect(emitted).toEqual([]);
  });

  it('emits nothing and calls no bridge when the bridge is not available', (): void => {
    updateBridgeService.available = false;

    const emitted: Action[] = expectEffect('');

    expect(emitted).toEqual([]);
    expect(getAvailableUpdate).not.toHaveBeenCalled();
  });
});
