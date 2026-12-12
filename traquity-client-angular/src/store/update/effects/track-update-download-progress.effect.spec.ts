import {beforeEach, describe, expect, it} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {EMPTY, Observable, tap} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {UpdateDownloadProgress} from '../../../bridge/update-bridge.type';
import {AppActions} from '../../app.actions';
import {UpdateActions} from '../update.actions';
import {trackUpdateDownloadProgress, TrackUpdateDownloadProgressEffectArgs} from './track-update-download-progress.effect';

type MockedUpdateBridgeService = {
  available: boolean
  downloadProgress$: Observable<UpdateDownloadProgress>
};

describe('trackUpdateDownloadProgress', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;
  let progressMarbles: string;
  let progressValues: Record<string, UpdateDownloadProgress>;
  let updateBridgeService: MockedUpdateBridgeService;
  let effectArgs: Omit<TrackUpdateDownloadProgressEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): Action[] {
    const emitted: Action[] = [];
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      updateBridgeService.downloadProgress$ = cold(progressMarbles, progressValues);
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      const effect$: Observable<Action> = trackUpdateDownloadProgress({actions$, ...effectArgs});
      expectObservable(effect$.pipe(tap((action: Action): number => emitted.push(action)))).toBe(expectedMarbles, expectedValues);
    });
    return emitted;
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-a';
    progressMarbles = '--p--v';
    progressValues = {
      p: {
        phase: 'downloading',
        receivedBytes: 40,
        totalBytes: 100,
        bytesPerSecond: 10,
        secondsRemaining: 6
      },
      v: {
        phase: 'verifying',
        receivedBytes: 0,
        totalBytes: null,
        bytesPerSecond: 0,
        secondsRemaining: null
      }
    };

    // marble alphabet of the action stream: `a` initializes the app
    actionValues = {
      a: AppActions.initialize()
    };

    updateBridgeService = {
      available: true,
      downloadProgress$: EMPTY
    };
    effectArgs = {updateBridgeService};
  });

  it('emits an action for every progress the bridge pushes', (): void => {
    const emitted: Action[] = expectEffect('---d--e', {
      d: UpdateActions.updateDownloadProgress({
        progress: {
          phase: 'downloading',
          receivedBytes: 40,
          totalBytes: 100,
          bytesPerSecond: 10,
          secondsRemaining: 6
        }
      }),
      e: UpdateActions.updateDownloadProgress({
        progress: {
          phase: 'verifying',
          receivedBytes: 0,
          totalBytes: null,
          bytesPerSecond: 0,
          secondsRemaining: null
        }
      })
    });

    expect(emitted).toEqual([
      UpdateActions.updateDownloadProgress({
        progress: {
          phase: 'downloading',
          receivedBytes: 40,
          totalBytes: 100,
          bytesPerSecond: 10,
          secondsRemaining: 6
        }
      }),
      UpdateActions.updateDownloadProgress({
        progress: {
          phase: 'verifying',
          receivedBytes: 0,
          totalBytes: null,
          bytesPerSecond: 0,
          secondsRemaining: null
        }
      })
    ]);
  });

  it('emits nothing when the bridge is not available', (): void => {
    updateBridgeService.available = false;

    const emitted: Action[] = expectEffect('');

    expect(emitted).toEqual([]);
  });
});
