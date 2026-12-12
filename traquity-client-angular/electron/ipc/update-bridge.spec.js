const {beforeEach, describe, expect, it, jest} = require('@jest/globals');

jest.mock('./trusted-channels.js', () => ({createTrustedChannels: jest.fn()}));

const {createTrustedChannels} = require('./trusted-channels.js');
const {createUpdateBridge} = require('./update-bridge.js');

/** @import {IpcMainLike, TrustedChannels} from './trusted-channels.js' */
/** @import {UpdateBridge, UpdateBridgeOptions, UpdateBridgeState, UpdateProgressWindowLike} from './update-bridge.js' */
/** @import {Release} from '../update/release-lookup.js' */
/** @import {UpdateDownloadResult} from '../update/update-download.js' */
/** @import {UpdateDialogs} from '../window/update-dialogs.js' */

const createTrustedChannelsMock = /** @type {jest.Mock<typeof createTrustedChannels>} */ (/** @type {unknown} */ (createTrustedChannels));

describe('updateBridge', () => {
  const folder = 'D:\\downloads';
  const previousFolder = 'E:\\updates';
  const archivePath = 'D:\\downloads\\traquity-1.6.0-windows-x64.zip';

  const handle = jest.fn(/** @type {TrustedChannels['handle']} */ (() => undefined));
  const on = jest.fn(/** @type {TrustedChannels['on']} */ (() => undefined));
  /** @type {jest.Mock<UpdateBridgeOptions['lookUpRelease']>} */
  const lookUpRelease = jest.fn();
  /** @type {jest.Mock<UpdateBridgeOptions['downloadUpdate']>} */
  const downloadUpdate = jest.fn();
  /** @type {jest.Mock<UpdateDialogs['pickDownloadDirectory']>} */
  const pickDownloadDirectory = jest.fn();
  const showInFolder = jest.fn(/** @type {UpdateDialogs['showInFolder']} */ (() => undefined));
  const hasEnoughFreeSpace = jest.fn(/** @type {UpdateBridgeOptions['hasEnoughFreeSpace']} */ (() => true));
  /** @type {jest.Mock<UpdateBridgeOptions['delay']>} */
  const delay = jest.fn();
  const send = jest.fn(/** @type {UpdateProgressWindowLike['webContents']['send']} */ (() => undefined));
  const getMainWindow = jest.fn(/** @type {() => UpdateProgressWindowLike | null} */ (() => ({webContents: {send}})));
  const isTrustedSender = jest.fn(/** @type {(event: unknown) => boolean} */ (() => true));
  const log = jest.fn(/** @type {(message: string) => void} */ (() => undefined));

  /** @type {IpcMainLike} */
  let ipcMain;
  /** @type {Release} */
  let release;
  /** @type {UpdateBridgeState} */
  let state;
  /** @type {AbortController} */
  let abortController;
  /** @type {boolean} */
  let tlsOverridden;
  /** @type {UpdateBridge} */
  let bridge;

  /**
   * @returns {Release}
   */
  function newRelease() {
    return {
      tag: '1.6.0',
      notes: '## Added',
      archive: {
        name: 'traquity-1.6.0-windows-x64.zip',
        sizeBytes: 160_000_000,
        url: 'https://github.com/aslopek/traquity/releases/download/1.6.0/traquity-1.6.0-windows-x64.zip'
      }
    };
  }

  /**
   * @param {string} channel
   * @returns {(event: unknown, ...args: unknown[]) => unknown}
   */
  function handleListenerFor(channel) {
    const call = handle.mock.calls.find(([registeredChannel]) => registeredChannel === channel);
    if (call == null) {
      throw new Error(`No handler registered for ${channel}`);
    }
    return call[1];
  }

  /**
   * @returns {void}
   */
  function createBridge() {
    bridge = createUpdateBridge({
      state,
      abortController,
      ipcMain,
      lookUpRelease,
      downloadUpdate,
      updateDialogs: {pickDownloadDirectory, showInFolder},
      hasEnoughFreeSpace,
      delay,
      platform: 'win32',
      arch: 'x64',
      getMainWindow,
      tlsOverridden,
      isTrustedSender,
      log
    });
    bridge.register();
  }

  beforeEach(() => {
    jest.clearAllMocks();
    ipcMain = {handle: () => undefined, on: () => undefined};
    release = newRelease();
    state = {
      release: null,
      folder: null,
      downloadedPath: null,
      runningDownload: null
    };
    abortController = new AbortController();
    tlsOverridden = false;

    lookUpRelease.mockImplementation(() => Promise.resolve({status: 'newer', release}));
    downloadUpdate.mockResolvedValue({status: 'completed', path: archivePath});
    pickDownloadDirectory.mockResolvedValue(folder);
    hasEnoughFreeSpace.mockReturnValue(true);
    delay.mockImplementation(() => new Promise(() => undefined));
    getMainWindow.mockReturnValue({webContents: {send}});
    createTrustedChannelsMock.mockReturnValue({handle, on});

    createBridge();
  });

  it('registers exactly the four request/response channels as trusted channels behind isTrustedSender', () => {
    expect(createTrustedChannelsMock.mock.calls).toEqual([[{ipcMain, isTrustedSender}]]);
    expect(handle.mock.calls.map(([channel]) => channel))
      .toEqual(['update:getAvailable', 'update:pickFolder', 'update:download', 'update:showInFolder']);
    expect(on).not.toHaveBeenCalled();
  });

  describe('update:getAvailable', () => {
    it('answers a newer release with the running platform, keeping the release', async () => {
      await expect(handleListenerFor('update:getAvailable')(undefined)).resolves.toEqual({
        version: '1.6.0',
        notes: '## Added',
        archiveSizeBytes: 160_000_000,
        platform: 'win32',
        arch: 'x64'
      });
      expect(state).toEqual({
        release: newRelease(),
        folder: null,
        downloadedPath: null,
        runningDownload: null
      });
    });

    it('answers no archive size for a release without an archive for the running platform', async () => {
      release.archive = null;

      await expect(handleListenerFor('update:getAvailable')(undefined)).resolves.toEqual({
        version: '1.6.0',
        notes: '## Added',
        archiveSizeBytes: null,
        platform: 'win32',
        arch: 'x64'
      });
    });

    it('hands the lookup the abort controller\'s signal', async () => {
      await handleListenerFor('update:getAvailable')(undefined);

      expect(lookUpRelease.mock.calls).toEqual([[abortController.signal]]);
      expect(lookUpRelease.mock.calls[0]?.[0]).toBe(abortController.signal);
    });

    it('answers null for the running version', async () => {
      lookUpRelease.mockResolvedValue({status: 'current'});

      await expect(handleListenerFor('update:getAvailable')(undefined)).resolves.toBeNull();
      expect(log).not.toHaveBeenCalled();
    });

    it('answers null for a failed lookup, logging its message', async () => {
      lookUpRelease.mockResolvedValue({
        status: 'failed',
        message: 'GitHub answered HTTP 403 for the latest release'
      });

      await expect(handleListenerFor('update:getAvailable')(undefined)).resolves.toBeNull();
      expect(log.mock.calls).toEqual([['[update] GitHub answered HTTP 403 for the latest release']]);
    });
  });

  describe('update:pickFolder', () => {
    beforeEach(() => {
      state.release = release;
      state.folder = previousFolder;
    });

    it('answers picked for a folder with enough free space, keeping the folder', async () => {
      await expect(handleListenerFor('update:pickFolder')(undefined)).resolves.toEqual({status: 'picked'});
      expect(pickDownloadDirectory.mock.calls).toEqual([['1.6.0']]);
      expect(hasEnoughFreeSpace.mock.calls).toEqual([[folder, 160_000_000]]);
      expect(state).toEqual({
        release: newRelease(),
        folder,
        downloadedPath: null,
        runningDownload: null
      });
    });

    it('answers cancelled when no folder was picked, forgetting the folder picked before', async () => {
      pickDownloadDirectory.mockResolvedValue(null);

      await expect(handleListenerFor('update:pickFolder')(undefined)).resolves.toEqual({status: 'cancelled'});
      expect(hasEnoughFreeSpace).not.toHaveBeenCalled();
      expect(state).toEqual({
        release: newRelease(),
        folder: null,
        downloadedPath: null,
        runningDownload: null
      });
    });

    it('answers insufficientSpace for a folder without enough free space, forgetting the folder picked before', async () => {
      hasEnoughFreeSpace.mockReturnValue(false);

      await expect(handleListenerFor('update:pickFolder')(undefined)).resolves.toEqual({
        status: 'insufficientSpace',
        folder
      });
      expect(state).toEqual({
        release: newRelease(),
        folder: null,
        downloadedPath: null,
        runningDownload: null
      });
    });

    it('throws without a newer release, opening no picker', async () => {
      state.release = null;

      await expect(handleListenerFor('update:pickFolder')(undefined)).rejects.toThrow('There is no update archive to download');
      expect(pickDownloadDirectory).not.toHaveBeenCalled();
    });

    it('throws for a release without an archive, opening no picker', async () => {
      release.archive = null;

      await expect(handleListenerFor('update:pickFolder')(undefined)).rejects.toThrow('There is no update archive to download');
      expect(pickDownloadDirectory).not.toHaveBeenCalled();
    });

    it('throws while a download runs, opening no picker', async () => {
      state.runningDownload = new Promise(() => undefined);

      await expect(handleListenerFor('update:pickFolder')(undefined)).rejects.toThrow('An update download is already running');
      expect(pickDownloadDirectory).not.toHaveBeenCalled();
    });
  });

  describe('update:download', () => {
    beforeEach(() => {
      state.release = release;
      state.folder = folder;
    });

    it('downloads the release\'s archive into the picked folder, consuming the folder and keeping the archive\'s path', async () => {
      await expect(handleListenerFor('update:download')(undefined)).resolves.toEqual({status: 'completed'});

      expect(downloadUpdate.mock.calls).toEqual([['1.6.0', newRelease().archive, folder, expect.any(Function), abortController.signal]]);
      expect(downloadUpdate.mock.calls[0]?.[4]).toBe(abortController.signal);
      expect(log).not.toHaveBeenCalled();
      expect(state).toEqual({
        release: newRelease(),
        folder: null,
        downloadedPath: archivePath,
        runningDownload: null
      });
    });

    it.each(/** @type {const} */ (['failed', 'unverified']))('answers %s, logging the message and keeping no path', async (status) => {
      downloadUpdate.mockResolvedValue({
        status,
        message: 'the reason'
      });

      await expect(handleListenerFor('update:download')(undefined)).resolves.toEqual({status});
      expect(log.mock.calls).toEqual([[`[update] the download of traquity-1.6.0-windows-x64.zip ended ${status}: the reason`]]);
      expect(state).toEqual({
        release: newRelease(),
        folder: null,
        downloadedPath: null,
        runningDownload: null
      });
    });

    describe('with a download reporting progress', () => {
      beforeEach(() => {
        downloadUpdate.mockImplementation((_tag, _archive, _folder, onProgress) => {
          onProgress({
            phase: 'downloading',
            receivedBytes: 1,
            totalBytes: 2,
            bytesPerSecond: 1,
            secondsRemaining: 1
          });

          return Promise.resolve({
            status: 'completed',
            path: archivePath
          });
        });
      });

      it('pushes the progress to the main window', async () => {
        await handleListenerFor('update:download')(undefined);

        expect(send.mock.calls).toEqual([['update:downloadProgress', {
          phase: 'downloading',
          receivedBytes: 1,
          totalBytes: 2,
          bytesPerSecond: 1,
          secondsRemaining: 1
        }]]);
      });

      it('pushes no progress without a main window', async () => {
        getMainWindow.mockReturnValue(null);

        await handleListenerFor('update:download')(undefined);

        expect(send).not.toHaveBeenCalled();
      });
    });

    it('keeps the running download while it runs', () => {
      /** @type {Promise<UpdateDownloadResult>} */
      const download = new Promise(() => undefined);
      downloadUpdate.mockReturnValue(download);

      void handleListenerFor('update:download')(undefined);

      expect(state).toEqual({
        release: newRelease(),
        folder: null,
        downloadedPath: null,
        runningDownload: download
      });
      expect(state.runningDownload).toBe(download);
    });

    it('throws while a download runs, starting none', async () => {
      state.runningDownload = new Promise(() => undefined);

      await expect(handleListenerFor('update:download')(undefined)).rejects.toThrow('An update download is already running');
      expect(downloadUpdate).not.toHaveBeenCalled();
    });

    it('throws without a picked folder, starting none', async () => {
      state.folder = null;

      await expect(handleListenerFor('update:download')(undefined)).rejects.toThrow('There is no folder picked for the update download');
      expect(downloadUpdate).not.toHaveBeenCalled();
    });
  });

  describe('update:showInFolder', () => {
    beforeEach(() => {
      state.downloadedPath = archivePath;
    });

    it('shows the archive the last download placed', async () => {
      await handleListenerFor('update:showInFolder')(undefined);

      expect(showInFolder.mock.calls).toEqual([[archivePath]]);
    });

    it('shows nothing without a completed download', async () => {
      state.downloadedPath = null;

      await handleListenerFor('update:showInFolder')(undefined);

      expect(showInFolder).not.toHaveBeenCalled();
    });
  });

  describe('stop', () => {
    it('aborts every request, resolving at once without a running download', async () => {
      await bridge.stop();

      expect(abortController.signal.aborted).toBe(true);
      expect(delay).not.toHaveBeenCalled();
    });

    describe('with a running download', () => {
      /** @type {() => void} */
      let finish;

      beforeEach(() => {
        state.runningDownload = new Promise(resolve => {
          finish = () => resolve({
            status: 'failed',
            message: 'This operation was aborted'
          });
        });
      });

      it('waits for the aborted download to end', async () => {
        let stopped = false;
        const stopping = bridge.stop().then(() => {
          stopped = true;
        });
        await Promise.resolve();
        expect(stopped).toBe(false);

        finish();
        await stopping;
        expect(stopped).toBe(true);
      });

      it('gives up waiting for the aborted download after 10 seconds', async () => {
        delay.mockResolvedValue(undefined);

        await bridge.stop();

        expect(delay.mock.calls).toEqual([[10_000]]);
      });
    });
  });

  describe('isDownloading', () => {
    it('answers false without a running download', () => {
      expect(bridge.isDownloading()).toBe(false);
    });

    describe('with a running download', () => {
      beforeEach(() => {
        state.runningDownload = new Promise(() => undefined);
      });

      it('answers true', () => {
        expect(bridge.isDownloading()).toBe(true);
      });

      it('answers false once the abort controller was called', () => {
        abortController.abort();

        expect(bridge.isDownloading()).toBe(false);
      });
    });
  });

  describe('when TLS verification is overridden', () => {
    beforeEach(() => {
      jest.clearAllMocks();
      tlsOverridden = true;
      createBridge();
    });

    it('registers no channel at all', () => {
      expect(handle).not.toHaveBeenCalled();
      expect(on).not.toHaveBeenCalled();
    });
  });
});
