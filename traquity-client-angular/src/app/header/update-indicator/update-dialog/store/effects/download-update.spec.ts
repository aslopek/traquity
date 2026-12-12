import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Action, Store} from '@ngrx/store';
import {Observable, of, tap} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {AvailableUpdate, UpdateFolderOutcome} from '../../../../../../bridge/update-bridge.type';
import {AppState} from '../../../../../../store/app.state';
import {NotificationActions} from '../../../../../../store/notification/notification.actions';
import {UpdateActions} from '../../../../../../store/update/update.actions';
import {getAvailableUpdate} from '../../../../../../store/update/update.selector';
import {downloadUpdatePipe} from './download-update';

type PickDownloadFolder = () => Observable<UpdateFolderOutcome>;
type Dispatch = (action: Action) => void;
type Select = (selector: unknown) => Observable<AvailableUpdate | null>;
type MockedStore = Pick<Store<AppState>, 'dispatch' | 'select'>;
type Close = () => void;

describe('downloadUpdatePipe', (): void => {
  let scheduler: TestScheduler;
  let clickMarbles: string;
  let responseMarbles: string;
  let outcome: UpdateFolderOutcome;
  let availableUpdate: AvailableUpdate | null;
  let pickDownloadFolder: jest.Mock<PickDownloadFolder>;
  let dispatch: jest.Mock<Dispatch>;
  let select: jest.Mock<Select>;
  let globalStore: MockedStore;
  let close: jest.Mock<Close>;

  function expectPipe(expectedMarbles: string, expectedValues?: Record<string, UpdateFolderOutcome>): UpdateFolderOutcome[] {
    const emitted: UpdateFolderOutcome[] = [];
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      pickDownloadFolder.mockReturnValue(cold(responseMarbles, {o: outcome}, new Error('An update download is already running')));
      const clicks$: Observable<void> = hot<void>(clickMarbles, {c: undefined});
      const outcomes$: Observable<UpdateFolderOutcome> = downloadUpdatePipe({pickDownloadFolder}, globalStore, {close})(clicks$);
      expectObservable(outcomes$.pipe(tap((value: UpdateFolderOutcome): number => emitted.push(value))))
        .toBe(expectedMarbles, expectedValues);
    });
    return emitted;
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    clickMarbles = '-c';
    responseMarbles = '--(o|)';
    outcome = {status: 'picked'};
    availableUpdate = {
      version: '1.6.0',
      notes: '## Added',
      archiveSizeBytes: 160000000,
      platform: 'win32',
      arch: 'x64'
    };

    pickDownloadFolder = jest.fn<PickDownloadFolder>();
    dispatch = jest.fn<Dispatch>();
    select = jest.fn<Select>((): Observable<AvailableUpdate | null> => of(availableUpdate));
    globalStore = {
      dispatch: dispatch as unknown as MockedStore['dispatch'],
      select: select as unknown as MockedStore['select']
    };
    close = jest.fn<Close>();
  });

  it('starts the download and closes the dialog once a folder is picked', (): void => {
    const emitted: UpdateFolderOutcome[] = expectPipe('---o', {
      o: {status: 'picked'}
    });

    expect(emitted).toEqual([{status: 'picked'}] satisfies UpdateFolderOutcome[]);
    expect(select).toHaveBeenCalledTimes(1);
    expect(select).toHaveBeenCalledWith(getAvailableUpdate);
    expect(pickDownloadFolder).toHaveBeenCalledTimes(1);
    expect(pickDownloadFolder).toHaveBeenCalledWith();
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith(UpdateActions.downloadUpdate());
    expect(close).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledWith();
  });

  it('raises an error with the folder\'s name and keeps the dialog open for a folder with too little free space', (): void => {
    outcome = {
      status: 'insufficientSpace',
      folder: 'D:\\downloads'
    };

    const emitted: UpdateFolderOutcome[] = expectPipe('---o', {
      o: {
        status: 'insufficientSpace',
        folder: 'D:\\downloads'
      } satisfies UpdateFolderOutcome
    });

    expect(emitted).toEqual([
      {
        status: 'insufficientSpace',
        folder: 'D:\\downloads'
      }
    ] satisfies UpdateFolderOutcome[]);
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch).toHaveBeenCalledWith(NotificationActions.addError({
      message: 'Not enough free space in D:\\downloads to download TraQuity 1.6.0.'
    }));
    expect(close).not.toHaveBeenCalled();
  });

  it('changes nothing for a cancelled pick', (): void => {
    outcome = {status: 'cancelled'};

    const emitted: UpdateFolderOutcome[] = expectPipe('---o', {o:
        {status: 'cancelled'} satisfies UpdateFolderOutcome
    });

    expect(emitted).toEqual([{status: 'cancelled'}]);
    expect(dispatch).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });

  it('changes nothing when the bridge call is rejected', (): void => {
    responseMarbles = '--#';

    const emitted: UpdateFolderOutcome[] = expectPipe('');

    expect(emitted).toEqual([]);
    expect(dispatch).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });

  it('opens no folder picker without an available update', (): void => {
    availableUpdate = null;

    const emitted: UpdateFolderOutcome[] = expectPipe('');

    expect(emitted).toEqual([]);
    expect(pickDownloadFolder).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });

  it('ignores further clicks while the folder picker is open', (): void => {
    clickMarbles = '-c-c';
    responseMarbles = '---(o|)';

    const emitted: UpdateFolderOutcome[] = expectPipe('----o', {o:
        {status: 'picked'} satisfies UpdateFolderOutcome
    });

    expect(emitted).toEqual([{status: 'picked'}] satisfies UpdateFolderOutcome[]);
    expect(pickDownloadFolder).toHaveBeenCalledTimes(1);
    expect(pickDownloadFolder).toHaveBeenCalledWith();
  });
});
