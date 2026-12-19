import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action, Store} from '@ngrx/store';
import {Observable, of, tap} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {AvailableUpdate, UpdateDownloadOutcome} from '../../../bridge/update-bridge.type';
import {AppState} from '../../app.state';
import {UpdateActions} from '../update.actions';
import {getAvailableUpdate} from '../update.selector';
import {downloadUpdate, DownloadUpdateEffectArgs} from './download-update.effect';

type DownloadUpdate = (keepJavaRuntime: boolean) => Observable<UpdateDownloadOutcome>;
type Select = (selector: unknown) => Observable<AvailableUpdate | null>;
type MockedStore = Pick<Store<AppState>, 'select'>;

describe('downloadUpdate', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;
  let responseMarbles: string;
  let outcome: UpdateDownloadOutcome;
  let availableUpdate: AvailableUpdate | null;
  let select: jest.Mock<Select>;
  let downloadUpdateMock: jest.Mock<DownloadUpdate>;
  let effectArgs: Omit<DownloadUpdateEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): Action[] {
    const emitted: Action[] = [];
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      downloadUpdateMock.mockReturnValue(cold(responseMarbles, {o: outcome}, new Error('An update download is already running')));
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      const effect$: Observable<Action> = downloadUpdate({actions$, ...effectArgs});
      expectObservable(effect$.pipe(tap((action: Action): number => emitted.push(action)))).toBe(expectedMarbles, expectedValues);
    });
    return emitted;
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-a';
    responseMarbles = '--(o|)';
    outcome = {status: 'ready'};
    availableUpdate = {
      version: '1.6.0',
      notes: '## Added',
      archiveSizeBytes: 160000000,
      platform: 'win32',
      arch: 'x64'
    };

    // marble alphabet of the action stream: `a` requests the update without keeping the Java runtime, `k` keeping it
    actionValues = {
      a: UpdateActions.downloadUpdate({keepJavaRuntime: false}),
      k: UpdateActions.downloadUpdate({keepJavaRuntime: true})
    };

    select = jest.fn<Select>((): Observable<AvailableUpdate | null> => of(availableUpdate));
    downloadUpdateMock = jest.fn<DownloadUpdate>();
    effectArgs = {
      store: {
        select: select as unknown as MockedStore['select']
      },
      updateBridgeService: {downloadUpdate: downloadUpdateMock}
    };
  });

  it('downloads through the bridge and marks the update ready', (): void => {
    const emitted: Action[] = expectEffect('---c', {
      c: UpdateActions.updateReady()
    });

    expect(emitted).toEqual([UpdateActions.updateReady()]);
    expect(select).toHaveBeenCalledTimes(1);
    expect(select).toHaveBeenCalledWith(getAvailableUpdate);
    expect(downloadUpdateMock).toHaveBeenCalledTimes(1);
    expect(downloadUpdateMock).toHaveBeenCalledWith(false);
  });

  it('passes on the choice to keep the Java runtime', (): void => {
    actionMarbles = '-k';

    const emitted: Action[] = expectEffect('---c', {
      c: UpdateActions.updateReady()
    });

    expect(emitted).toEqual([UpdateActions.updateReady()]);
    expect(downloadUpdateMock).toHaveBeenCalledTimes(1);
    expect(downloadUpdateMock).toHaveBeenCalledWith(true);
  });

  it('fails the update with the unpacking message for an archive that could not be unpacked', (): void => {
    outcome = {status: 'unpackFailed'};

    const emitted: Action[] = expectEffect('---f', {
      f: UpdateActions.updateDownloadFailed({message: 'TraQuity 1.6.0 could not be unpacked.'})
    });

    expect(emitted).toEqual([UpdateActions.updateDownloadFailed({message: 'TraQuity 1.6.0 could not be unpacked.'})]);
  });

  it('fails the download with the verification message for an unverified archive', (): void => {
    outcome = {status: 'unverified'};

    const emitted: Action[] = expectEffect('---f', {
      f: UpdateActions.updateDownloadFailed({message: 'The download of TraQuity 1.6.0 could not be verified.'})
    });

    expect(emitted).toEqual([UpdateActions.updateDownloadFailed({message: 'The download of TraQuity 1.6.0 could not be verified.'})]);
  });

  it('fails the download with the failure message for a failed download', (): void => {
    outcome = {status: 'failed'};

    const emitted: Action[] = expectEffect('---f', {
      f: UpdateActions.updateDownloadFailed({message: 'The download of TraQuity 1.6.0 failed.'})
    });

    expect(emitted).toEqual([UpdateActions.updateDownloadFailed({message: 'The download of TraQuity 1.6.0 failed.'})]);
  });

  it('fails the download with the failure message when the bridge call is rejected', (): void => {
    responseMarbles = '--#';

    const emitted: Action[] = expectEffect('---f', {
      f: UpdateActions.updateDownloadFailed({message: 'The download of TraQuity 1.6.0 failed.'})
    });

    expect(emitted).toEqual([UpdateActions.updateDownloadFailed({message: 'The download of TraQuity 1.6.0 failed.'})]);
  });

  it('drops a download requested while one runs', (): void => {
    actionMarbles = '-a-a';
    responseMarbles = '---(o|)';

    const emitted: Action[] = expectEffect('----c', {
      c: UpdateActions.updateReady()
    });

    expect(emitted).toEqual([UpdateActions.updateReady()]);
    expect(downloadUpdateMock).toHaveBeenCalledTimes(1);
    expect(downloadUpdateMock).toHaveBeenCalledWith(false);
  });

  it('downloads nothing without an available update', (): void => {
    availableUpdate = null;

    const emitted: Action[] = expectEffect('-');

    expect(emitted).toEqual([]);
    expect(downloadUpdateMock).not.toHaveBeenCalled();
  });
});
