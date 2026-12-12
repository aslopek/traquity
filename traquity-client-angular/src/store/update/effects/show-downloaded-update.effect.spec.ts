import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Observable, tap} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {UpdateActions} from '../update.actions';
import {showDownloadedUpdate, ShowDownloadedUpdateEffectArgs} from './show-downloaded-update.effect';

type ShowDownloadInFolder = () => Observable<void>;

describe('showDownloadedUpdate', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;
  let responseMarbles: string;
  let showDownloadInFolder: jest.Mock<ShowDownloadInFolder>;
  let effectArgs: Omit<ShowDownloadedUpdateEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, void>): void[] {
    const emitted: void[] = [];
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      showDownloadInFolder.mockReturnValue(cold<void>(responseMarbles, {v: undefined}, new Error('the bridge is not available')));
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      const effect$: Observable<void> = showDownloadedUpdate({actions$, ...effectArgs});
      expectObservable(effect$.pipe(tap((value: void): number => emitted.push(value)))).toBe(expectedMarbles, expectedValues);
    });
    return emitted;
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-s';
    responseMarbles = '--(v|)';

    // marble alphabet of the action stream: `s` asks to show the downloaded update
    actionValues = {
      s: UpdateActions.showDownloadedUpdate()
    };

    showDownloadInFolder = jest.fn<ShowDownloadInFolder>();
    effectArgs = {updateBridgeService: {showDownloadInFolder}};
  });

  it('shows the downloaded archive in its folder through the bridge', (): void => {
    const emitted: void[] = expectEffect('---v', {v: undefined});

    expect(emitted).toEqual([undefined]);
    expect(showDownloadInFolder).toHaveBeenCalledTimes(1);
    expect(showDownloadInFolder).toHaveBeenCalledWith();
  });

  it('emits nothing when the bridge call is rejected', (): void => {
    responseMarbles = '--#';

    const emitted: void[] = expectEffect('');

    expect(emitted).toEqual([]);
  });

  it('drops a request while the file manager is being opened', (): void => {
    actionMarbles = '-s-s';
    responseMarbles = '---(v|)';

    const emitted: void[] = expectEffect('----v', {v: undefined});

    expect(emitted).toEqual([undefined]);
    expect(showDownloadInFolder).toHaveBeenCalledTimes(1);
    expect(showDownloadInFolder).toHaveBeenCalledWith();
  });
});
