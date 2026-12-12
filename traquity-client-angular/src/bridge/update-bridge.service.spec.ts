import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {firstValueFrom, Subscription} from 'rxjs';
import {BridgeHost} from './bridge-host.token';
import {UpdateBridgeService} from './update-bridge.service';
import {
  AvailableUpdate,
  TraQuityUpdateBridge,
  UpdateDownloadOutcome,
  UpdateDownloadProgress,
  UpdateFolderOutcome
} from './update-bridge.type';

type GetAvailableUpdate = () => Promise<AvailableUpdate | null>;
type PickDownloadFolder = () => Promise<UpdateFolderOutcome>;
type DownloadUpdate = () => Promise<UpdateDownloadOutcome>;
type ShowDownloadInFolder = () => Promise<void>;
type OnUpdateDownloadProgress = (listener: (progress: UpdateDownloadProgress) => void) => () => void;

describe('UpdateBridgeService', (): void => {
  let availableUpdate: AvailableUpdate;
  let folderOutcome: UpdateFolderOutcome;
  let downloadOutcome: UpdateDownloadOutcome;
  let getAvailableUpdate: jest.Mock<GetAvailableUpdate>;
  let pickDownloadFolder: jest.Mock<PickDownloadFolder>;
  let downloadUpdate: jest.Mock<DownloadUpdate>;
  let showDownloadInFolder: jest.Mock<ShowDownloadInFolder>;
  let onUpdateDownloadProgress: jest.Mock<OnUpdateDownloadProgress>;
  let unsubscribeUpdateDownloadProgress: jest.Mock<() => void>;
  let service: UpdateBridgeService;

  beforeEach((): void => {
    availableUpdate = {version: '1.6.0', notes: '## Added', archiveSizeBytes: 160000000, platform: 'win32', arch: 'x64'};
    folderOutcome = {status: 'insufficientSpace', folder: 'D:\\downloads'};
    downloadOutcome = {status: 'unverified'};

    getAvailableUpdate = jest.fn<GetAvailableUpdate>(() => Promise.resolve(availableUpdate));
    pickDownloadFolder = jest.fn<PickDownloadFolder>(() => Promise.resolve(folderOutcome));
    downloadUpdate = jest.fn<DownloadUpdate>(() => Promise.resolve(downloadOutcome));
    showDownloadInFolder = jest.fn<ShowDownloadInFolder>(() => Promise.resolve());
    unsubscribeUpdateDownloadProgress = jest.fn<() => void>();
    onUpdateDownloadProgress = jest.fn<OnUpdateDownloadProgress>(() => unsubscribeUpdateDownloadProgress);

    const traquityUpdate: TraQuityUpdateBridge = {
      getAvailableUpdate,
      pickDownloadFolder,
      downloadUpdate,
      showDownloadInFolder,
      onUpdateDownloadProgress
    };
    const bridgeHost: BridgeHost = {traquityUpdate};
    service = new UpdateBridgeService(bridgeHost);
  });

  it('reports the bridge as available', (): void => {
    expect(service.available).toBe(true);
  });

  it('does not call the bridge before subscription for getAvailableUpdate', (): void => {
    service.getAvailableUpdate();

    expect(getAvailableUpdate).not.toHaveBeenCalled();
  });

  it('resolves the available update through the bridge', async (): Promise<void> => {
    await expect(firstValueFrom(service.getAvailableUpdate())).resolves.toEqual({
      version: '1.6.0',
      notes: '## Added',
      archiveSizeBytes: 160000000,
      platform: 'win32',
      arch: 'x64'
    });
    expect(getAvailableUpdate).toHaveBeenCalledTimes(1);
    expect(getAvailableUpdate).toHaveBeenCalledWith();
  });

  it('does not call the bridge before subscription for pickDownloadFolder', (): void => {
    service.pickDownloadFolder();

    expect(pickDownloadFolder).not.toHaveBeenCalled();
  });

  it('picks the download folder through the bridge', async (): Promise<void> => {
    await expect(firstValueFrom(service.pickDownloadFolder())).resolves.toEqual({status: 'insufficientSpace', folder: 'D:\\downloads'});
    expect(pickDownloadFolder).toHaveBeenCalledTimes(1);
    expect(pickDownloadFolder).toHaveBeenCalledWith();
  });

  it('does not call the bridge before subscription for downloadUpdate', (): void => {
    service.downloadUpdate();

    expect(downloadUpdate).not.toHaveBeenCalled();
  });

  it('downloads the update through the bridge', async (): Promise<void> => {
    await expect(firstValueFrom(service.downloadUpdate())).resolves.toEqual({status: 'unverified'});
    expect(downloadUpdate).toHaveBeenCalledTimes(1);
    expect(downloadUpdate).toHaveBeenCalledWith();
  });

  it('does not call the bridge before subscription for showDownloadInFolder', (): void => {
    service.showDownloadInFolder();

    expect(showDownloadInFolder).not.toHaveBeenCalled();
  });

  it('shows the download in its folder through the bridge', async (): Promise<void> => {
    await firstValueFrom(service.showDownloadInFolder());

    expect(showDownloadInFolder).toHaveBeenCalledTimes(1);
    expect(showDownloadInFolder).toHaveBeenCalledWith();
  });

  it('registers no download progress listener before subscription', (): void => {
    const observable = service.downloadProgress$;
    void observable;

    expect(onUpdateDownloadProgress).not.toHaveBeenCalled();
  });

  it('emits progress events pushed by the bridge', (): void => {
    const received: UpdateDownloadProgress[] = [];

    service.downloadProgress$.subscribe((progress: UpdateDownloadProgress): void => {
      received.push(progress);
    });
    const listener = onUpdateDownloadProgress.mock.calls[0]?.[0];
    listener?.({phase: 'verifying', receivedBytes: 0, totalBytes: null, bytesPerSecond: 0, secondsRemaining: null});

    expect(received).toEqual([{phase: 'verifying', receivedBytes: 0, totalBytes: null, bytesPerSecond: 0, secondsRemaining: null}]);
  });

  it('unsubscribes from the bridge on unsubscribe', (): void => {
    const subscription: Subscription = service.downloadProgress$.subscribe();
    subscription.unsubscribe();

    expect(unsubscribeUpdateDownloadProgress).toHaveBeenCalledTimes(1);
    expect(unsubscribeUpdateDownloadProgress).toHaveBeenCalledWith();
  });

  describe('without a bridge', (): void => {
    beforeEach((): void => {
      service = new UpdateBridgeService({});
    });

    it('reports the bridge as unavailable', (): void => {
      expect(service.available).toBe(false);
    });

    it.each([
      ['getAvailableUpdate', (): unknown => firstValueFrom(service.getAvailableUpdate())],
      ['pickDownloadFolder', (): unknown => firstValueFrom(service.pickDownloadFolder())],
      ['downloadUpdate', (): unknown => firstValueFrom(service.downloadUpdate())],
      ['showDownloadInFolder', (): unknown => firstValueFrom(service.showDownloadInFolder())],
      ['downloadProgress$', (): unknown => firstValueFrom(service.downloadProgress$)]
    ])('rejects %s', async (_name: string, call: () => unknown): Promise<void> => {
      await expect(call()).rejects.toThrow('The traquity bridge is not available');
    });
  });
});
