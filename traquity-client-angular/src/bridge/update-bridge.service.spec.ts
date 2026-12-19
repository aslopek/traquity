import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {firstValueFrom, Subscription} from 'rxjs';
import {BridgeHost} from './bridge-host.token';
import {UpdateBridgeService} from './update-bridge.service';
import {
  AvailableUpdate,
  TraQuityUpdateBridge,
  UpdateDownloadOutcome,
  UpdateDownloadProgress,
  UpdateInstallation
} from './update-bridge.type';

type GetAvailableUpdate = () => Promise<AvailableUpdate | null>;
type GetUpdateInstallation = () => Promise<UpdateInstallation | null>;
type DownloadUpdate = (keepJavaRuntime: boolean) => Promise<UpdateDownloadOutcome>;
type RestartToUpdate = () => void;
type OnUpdateDownloadProgress = (listener: (progress: UpdateDownloadProgress) => void) => () => void;

describe('UpdateBridgeService', (): void => {
  let availableUpdate: AvailableUpdate;
  let installation: UpdateInstallation;
  let downloadOutcome: UpdateDownloadOutcome;
  let getAvailableUpdate: jest.Mock<GetAvailableUpdate>;
  let getUpdateInstallation: jest.Mock<GetUpdateInstallation>;
  let downloadUpdate: jest.Mock<DownloadUpdate>;
  let restartToUpdate: jest.Mock<RestartToUpdate>;
  let onUpdateDownloadProgress: jest.Mock<OnUpdateDownloadProgress>;
  let unsubscribeUpdateDownloadProgress: jest.Mock<() => void>;
  let service: UpdateBridgeService;

  beforeEach((): void => {
    availableUpdate = {version: '1.6.0', notes: '## Added', archiveSizeBytes: 160000000, platform: 'win32', arch: 'x64'};
    installation = {
      appDirectory: 'C:\\Apps\\TraQuity',
      javaRuntimeExists: true,
      enoughSpace: true
    };
    downloadOutcome = {status: 'ready'};

    getAvailableUpdate = jest.fn<GetAvailableUpdate>(() => Promise.resolve(availableUpdate));
    getUpdateInstallation = jest.fn<GetUpdateInstallation>(() => Promise.resolve(installation));
    downloadUpdate = jest.fn<DownloadUpdate>(() => Promise.resolve(downloadOutcome));
    restartToUpdate = jest.fn<RestartToUpdate>();
    unsubscribeUpdateDownloadProgress = jest.fn<() => void>();
    onUpdateDownloadProgress = jest.fn<OnUpdateDownloadProgress>(() => unsubscribeUpdateDownloadProgress);

    const traquityUpdate: TraQuityUpdateBridge = {
      getAvailableUpdate,
      getUpdateInstallation,
      downloadUpdate,
      restartToUpdate,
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

  it('does not call the bridge before subscription for getInstallation', (): void => {
    service.getInstallation();

    expect(getUpdateInstallation).not.toHaveBeenCalled();
  });

  it('resolves the installation through the bridge', async (): Promise<void> => {
    await expect(firstValueFrom(service.getInstallation())).resolves.toEqual({
      appDirectory: 'C:\\Apps\\TraQuity',
      javaRuntimeExists: true,
      enoughSpace: true
    });
    expect(getUpdateInstallation).toHaveBeenCalledTimes(1);
    expect(getUpdateInstallation).toHaveBeenCalledWith();
  });

  it('does not call the bridge before subscription for downloadUpdate', (): void => {
    service.downloadUpdate(true);

    expect(downloadUpdate).not.toHaveBeenCalled();
  });

  it('downloads the update through the bridge, passing on whether to keep the Java runtime', async (): Promise<void> => {
    await expect(firstValueFrom(service.downloadUpdate(true))).resolves.toEqual({status: 'ready'});
    expect(downloadUpdate).toHaveBeenCalledTimes(1);
    expect(downloadUpdate).toHaveBeenCalledWith(true);
  });

  it('restarts to update through the bridge', (): void => {
    service.restartToUpdate();

    expect(restartToUpdate).toHaveBeenCalledTimes(1);
    expect(restartToUpdate).toHaveBeenCalledWith();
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
    listener?.({
      phase: 'verifying',
      receivedBytes: 0,
      totalBytes: null,
      bytesPerSecond: 0,
      secondsRemaining: null
    });

    expect(received).toEqual([{
      phase: 'verifying',
      receivedBytes: 0,
      totalBytes: null,
      bytesPerSecond: 0,
      secondsRemaining: null
    }]);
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

    it('throws on restartToUpdate', (): void => {
      expect((): void => service.restartToUpdate()).toThrow('The traquity bridge is not available');
    });

    it('reports the bridge as unavailable', (): void => {
      expect(service.available).toBe(false);
    });

    it.each([
      ['getAvailableUpdate', (): unknown => firstValueFrom(service.getAvailableUpdate())],
      ['getInstallation', (): unknown => firstValueFrom(service.getInstallation())],
      ['downloadUpdate', (): unknown => firstValueFrom(service.downloadUpdate(false))],
      ['downloadProgress$', (): unknown => firstValueFrom(service.downloadProgress$)]
    ])('rejects %s', async (_name: string, call: () => unknown): Promise<void> => {
      await expect(call()).rejects.toThrow('The traquity bridge is not available');
    });
  });
});
