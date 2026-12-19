const {beforeEach, describe, expect, it, jest} = require('@jest/globals');

jest.mock('./trusted-channels.js', () => ({createTrustedChannels: jest.fn()}));

const {createTrustedChannels} = require('./trusted-channels.js');
const {createUpdateBridge} = require('./update-bridge.js');

/** @import {IpcMainLike, TrustedChannels} from './trusted-channels.js' */
/** @import {UpdateBridge, UpdateBridgeOptions, UpdateBridgeState, UpdateProgressWindowLike} from './update-bridge.js' */
/** @import {Release} from '../update/release-lookup.js' */
/** @import {UpdateDirectories} from '../update/installation.js' */
/** @import {PreparedUpdate} from '../update/prepare-update.js' */

const createTrustedChannelsMock = /** @type {jest.Mock<typeof createTrustedChannels>} */ (/** @type {unknown} */ (createTrustedChannels));

describe('updateBridge', () => {
  const appDirectory = 'D:\\Apps\\TraQuity';
  const javaDirectory = 'D:\\Apps\\TraQuity\\java';
  const newAppDirectory = 'D:\\Apps\\.TraQuity.update\\unpacked\\TraQuity';

  const handle = jest.fn(/** @type {TrustedChannels['handle']} */ (() => undefined));
  const on = jest.fn(/** @type {TrustedChannels['on']} */ (() => undefined));
  /** @type {jest.Mock<UpdateBridgeOptions['lookUpRelease']>} */
  const lookUpRelease = jest.fn();
  /** @type {jest.Mock<UpdateBridgeOptions['downloadedJavaDirectory']>} */
  const downloadedJavaDirectory = jest.fn();
  /** @type {jest.Mock<UpdateBridgeOptions['updateDirectoriesOf']>} */
  const updateDirectoriesOf = jest.fn();
  /** @type {jest.Mock<UpdateBridgeOptions['inspectInstallation']>} */
  const inspectInstallation = jest.fn();
  /** @type {jest.Mock<UpdateBridgeOptions['prepareUpdate']>} */
  const prepareUpdate = jest.fn();
  const startInstaller = jest.fn(/** @type {UpdateBridgeOptions['startInstaller']} */ (async () => undefined));
  const quit = jest.fn(/** @type {UpdateBridgeOptions['quit']} */ (() => undefined));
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
  /** @type {UpdateDirectories} */
  let directories;
  /** @type {UpdateBridgeState} */
  let state;
  /** @type {AbortController} */
  let abortController;
  /** @type {boolean} */
  let tlsOverridden;
  /** @type {string | null} */
  let configuredAppDirectory;
  /** @type {UpdateBridge} */
  let bridge;

  /**
   * @returns {Release}
   */
  function newRelease() {
    return {
      tag: '1.8.0',
      notes: '## Added',
      archive: {
        name: 'traquity-1.8.0-windows-x64.zip',
        sizeBytes: 160_000_000,
        url: 'https://github.com/aslopek/traquity/releases/download/1.8.0/traquity-1.8.0-windows-x64.zip'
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
   * @param {string} channel
   * @returns {(event: unknown, ...args: unknown[]) => void}
   */
  function onListenerFor(channel) {
    const call = on.mock.calls.find(([registeredChannel]) => registeredChannel === channel);
    if (call == null) {
      throw new Error(`No listener registered for ${channel}`);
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
      appDirectory: configuredAppDirectory,
      downloadedJavaDirectory,
      updateDirectoriesOf,
      inspectInstallation,
      prepareUpdate,
      startInstaller,
      quit,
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
    directories = {
      staging: 'D:\\Apps\\.TraQuity.update',
      previous: 'D:\\Apps\\.TraQuity.previous'
    };
    state = {
      release: null,
      runningDownload: null,
      readyUpdate: null,
      relaunchRequested: false
    };
    abortController = new AbortController();
    tlsOverridden = false;
    configuredAppDirectory = appDirectory;

    lookUpRelease.mockImplementation(() => Promise.resolve({status: 'newer', release}));
    downloadedJavaDirectory.mockReturnValue(javaDirectory);
    updateDirectoriesOf.mockReturnValue(directories);
    inspectInstallation.mockReturnValue({
      appDirectory,
      javaRuntimeExists: true,
      enoughSpace: true
    });
    prepareUpdate.mockResolvedValue({
      status: 'ready',
      appDirectory: newAppDirectory
    });
    delay.mockImplementation(() => new Promise(() => undefined));
    getMainWindow.mockReturnValue({webContents: {send}});
    createTrustedChannelsMock.mockReturnValue({handle, on});

    createBridge();
  });

  it('registers the three request/response channels and the one one-way channel as trusted channels', () => {
    expect(createTrustedChannelsMock.mock.calls).toEqual([[{ipcMain, isTrustedSender}]]);
    expect(handle.mock.calls.map(([channel]) => channel)).toEqual(['update:getAvailable', 'update:getInstallation', 'update:download']);
    expect(on.mock.calls.map(([channel]) => channel)).toEqual(['update:restart']);
  });

  describe('update:getAvailable', () => {
    it('answers a newer release with the running platform, keeping the release', async () => {
      await expect(handleListenerFor('update:getAvailable')(undefined)).resolves.toEqual({
        version: '1.8.0',
        notes: '## Added',
        archiveSizeBytes: 160_000_000,
        platform: 'win32',
        arch: 'x64'
      });
      expect(state).toEqual({
        release: newRelease(),
        runningDownload: null,
        readyUpdate: null,
        relaunchRequested: false
      });
    });

    it('answers no archive size for a release without an archive for the running platform', async () => {
      release.archive = null;

      await expect(handleListenerFor('update:getAvailable')(undefined)).resolves.toEqual({
        version: '1.8.0',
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
    });

    it('answers null for a failed lookup', async () => {
      lookUpRelease.mockResolvedValue({
        status: 'failed',
        message: 'GitHub answered HTTP 403 for the latest release'
      });

      await expect(handleListenerFor('update:getAvailable')(undefined)).resolves.toBeNull();
    });
  });

  describe('update:getInstallation', () => {
    beforeEach(() => {
      state.release = release;
    });

    it('answers what the inspection found for the release\'s archive', () => {
      expect(handleListenerFor('update:getInstallation')(undefined)).toEqual({
        appDirectory,
        javaRuntimeExists: true,
        enoughSpace: true
      });
      expect(inspectInstallation.mock.calls).toEqual([[appDirectory, javaDirectory, 160_000_000]]);
    });

    it('inspects without a Java directory when TraQuity downloaded no runtime', () => {
      downloadedJavaDirectory.mockReturnValue(null);

      handleListenerFor('update:getInstallation')(undefined);

      expect(inspectInstallation.mock.calls).toEqual([[appDirectory, null, 160_000_000]]);
    });

    it('answers null without a release', () => {
      state.release = null;

      expect(handleListenerFor('update:getInstallation')(undefined)).toBeNull();
      expect(inspectInstallation).not.toHaveBeenCalled();
    });

    it('answers null for a release without an archive', () => {
      release.archive = null;

      expect(handleListenerFor('update:getInstallation')(undefined)).toBeNull();
      expect(inspectInstallation).not.toHaveBeenCalled();
    });

    it('answers null without an app directory', () => {
      configuredAppDirectory = null;
      jest.clearAllMocks();
      createBridge();

      expect(handleListenerFor('update:getInstallation')(undefined)).toBeNull();
      expect(inspectInstallation).not.toHaveBeenCalled();
    });

    it('answers null for an inspection that throws', () => {
      inspectInstallation.mockImplementation(() => {
        throw new Error('EACCES');
      });

      expect(handleListenerFor('update:getInstallation')(undefined)).toBeNull();
    });
  });

  describe('update:download', () => {
    beforeEach(() => {
      state.release = release;
    });

    it('prepares the update in the directories beside the app directory and keeps it as ready', async () => {
      await expect(handleListenerFor('update:download')(undefined, true)).resolves.toEqual({status: 'ready'});

      expect(updateDirectoriesOf.mock.calls).toEqual([[appDirectory]]);
      expect(prepareUpdate.mock.calls)
        .toEqual([['1.8.0', newRelease().archive, directories, expect.any(Function), abortController.signal]]);
      expect(prepareUpdate.mock.calls[0]?.[4]).toBe(abortController.signal);
      expect(state).toEqual({
        release: newRelease(),
        runningDownload: null,
        readyUpdate: {
          appDirectory: newAppDirectory,
          keepJavaRuntime: true
        },
        relaunchRequested: false
      });
    });

    it('keeps the choice not to keep the Java runtime', async () => {
      await handleListenerFor('update:download')(undefined, false);

      expect(state).toEqual({
        release: newRelease(),
        runningDownload: null,
        readyUpdate: {
          appDirectory: newAppDirectory,
          keepJavaRuntime: false
        },
        relaunchRequested: false
      });
    });

    it.each(/** @type {const} */ (['failed', 'unverified', 'unpackFailed']))('answers %s, keeping no update',
      async (status) => {
        prepareUpdate.mockResolvedValue(/** @type {PreparedUpdate} */ ({
          status,
          message: 'the reason'
        }));

        await expect(handleListenerFor('update:download')(undefined, false)).resolves.toEqual({status});
        expect(state).toEqual({
          release: newRelease(),
          runningDownload: null,
          readyUpdate: null,
          relaunchRequested: false
        });
      });

    describe('with an update reporting progress', () => {
      beforeEach(() => {
        prepareUpdate.mockImplementation((_tag, _archive, _directories, onProgress) => {
          onProgress({
            phase: 'downloading',
            receivedBytes: 1,
            totalBytes: 2,
            bytesPerSecond: 1,
            secondsRemaining: 1
          });
          return Promise.resolve({
            status: 'ready',
            appDirectory: newAppDirectory
          });
        });
      });

      it('pushes the progress to the main window', async () => {
        await handleListenerFor('update:download')(undefined, false);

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

        await handleListenerFor('update:download')(undefined, false);

        expect(send).not.toHaveBeenCalled();
      });
    });

    it('keeps the running update while it runs', () => {
      /** @type {Promise<PreparedUpdate>} */
      const update = new Promise(() => undefined);
      prepareUpdate.mockReturnValue(update);

      void handleListenerFor('update:download')(undefined, false);

      expect(state.runningDownload).toBe(update);
    });

    it.each([['a string', 'true'], ['a number', 1], ['nothing', undefined]])('throws for %s as the argument, preparing nothing',
      async (_name, argument) => {
        await expect(handleListenerFor('update:download')(undefined, argument))
          .rejects.toThrow('Invalid keepJavaRuntime argument for update:download');
        expect(prepareUpdate).not.toHaveBeenCalled();
      });

    it('throws while an update is prepared, preparing none', async () => {
      state.runningDownload = new Promise(() => undefined);

      await expect(handleListenerFor('update:download')(undefined, false)).rejects.toThrow('An update download is already running');
      expect(prepareUpdate).not.toHaveBeenCalled();
    });

    it('throws once an update is ready, preparing none', async () => {
      state.readyUpdate = {
        appDirectory: newAppDirectory,
        keepJavaRuntime: false
      };

      await expect(handleListenerFor('update:download')(undefined, false)).rejects.toThrow('An update is already ready to install');
      expect(prepareUpdate).not.toHaveBeenCalled();
    });

    it('throws without a release, preparing none', async () => {
      state.release = null;

      await expect(handleListenerFor('update:download')(undefined, false))
        .rejects.toThrow('There is no update to download or no app directory to install it into');
      expect(prepareUpdate).not.toHaveBeenCalled();
    });

    it('throws for a release without an archive, preparing none', async () => {
      release.archive = null;

      await expect(handleListenerFor('update:download')(undefined, false))
        .rejects.toThrow('There is no update to download or no app directory to install it into');
      expect(prepareUpdate).not.toHaveBeenCalled();
    });

    it('throws without an app directory, preparing none', async () => {
      configuredAppDirectory = null;
      jest.clearAllMocks();
      createBridge();

      await expect(handleListenerFor('update:download')(undefined, false))
        .rejects.toThrow('There is no update to download or no app directory to install it into');
      expect(prepareUpdate).not.toHaveBeenCalled();
    });

    it('throws without enough free space, preparing none', async () => {
      inspectInstallation.mockReturnValue({
        appDirectory,
        javaRuntimeExists: true,
        enoughSpace: false
      });

      await expect(handleListenerFor('update:download')(undefined, false)).rejects.toThrow('There is not enough free space for the update');
      expect(inspectInstallation.mock.calls).toEqual([[appDirectory, javaDirectory, 160_000_000]]);
      expect(prepareUpdate).not.toHaveBeenCalled();
    });
  });

  describe('update:restart', () => {
    it('does nothing without a ready update', () => {
      onListenerFor('update:restart')(undefined);

      expect(state).toEqual({
        release: null,
        runningDownload: null,
        readyUpdate: null,
        relaunchRequested: false
      });
      expect(quit).not.toHaveBeenCalled();
    });

    it('quits and asks for the new version to start once an update is ready', () => {
      state.readyUpdate = {
        appDirectory: newAppDirectory,
        keepJavaRuntime: false
      };

      onListenerFor('update:restart')(undefined);

      expect(state).toEqual({
        release: null,
        runningDownload: null,
        readyUpdate: {
          appDirectory: newAppDirectory,
          keepJavaRuntime: false
        },
        relaunchRequested: true
      });
      expect(quit).toHaveBeenCalledTimes(1);
      expect(quit).toHaveBeenCalledWith();
    });
  });

  describe('install', () => {
    beforeEach(() => {
      state.release = release;
      state.readyUpdate = {
        appDirectory: newAppDirectory,
        keepJavaRuntime: true
      };
    });

    it('starts the installer without a relaunch, forgetting the ready update', async () => {
      expect(await bridge.install(false)).toBe(true);

      expect(updateDirectoriesOf.mock.calls).toEqual([[appDirectory]]);
      expect(startInstaller.mock.calls).toEqual([[{
        appDirectory,
        newAppDirectory,
        stagingDirectory: 'D:\\Apps\\.TraQuity.update',
        previousDirectory: 'D:\\Apps\\.TraQuity.previous',
        javaDirectory,
        keepJavaRuntime: true,
        relaunch: false
      }]]);
      expect(state).toEqual({
        release: newRelease(),
        runningDownload: null,
        readyUpdate: null,
        relaunchRequested: false
      });
    });

    it('starts the installer with a relaunch when asked for one', async () => {
      expect(await bridge.install(true)).toBe(true);

      expect(startInstaller.mock.calls).toEqual([[{
        appDirectory,
        newAppDirectory,
        stagingDirectory: 'D:\\Apps\\.TraQuity.update',
        previousDirectory: 'D:\\Apps\\.TraQuity.previous',
        javaDirectory,
        keepJavaRuntime: true,
        relaunch: true
      }]]);
    });

    it('starts the installer with a relaunch once a restart was requested', async () => {
      state.relaunchRequested = true;

      expect(await bridge.install(false)).toBe(true);

      expect(startInstaller.mock.calls).toEqual([[{
        appDirectory,
        newAppDirectory,
        stagingDirectory: 'D:\\Apps\\.TraQuity.update',
        previousDirectory: 'D:\\Apps\\.TraQuity.previous',
        javaDirectory,
        keepJavaRuntime: true,
        relaunch: true
      }]]);
    });

    it('starts the installer without a Java directory when TraQuity downloaded no runtime', async () => {
      downloadedJavaDirectory.mockReturnValue(null);

      expect(await bridge.install(false)).toBe(true);

      expect(startInstaller.mock.calls).toEqual([[{
        appDirectory,
        newAppDirectory,
        stagingDirectory: 'D:\\Apps\\.TraQuity.update',
        previousDirectory: 'D:\\Apps\\.TraQuity.previous',
        javaDirectory: null,
        keepJavaRuntime: true,
        relaunch: false
      }]]);
    });

    it('answers false without a ready update', async () => {
      state.readyUpdate = null;

      expect(await bridge.install(false)).toBe(false);
      expect(startInstaller).not.toHaveBeenCalled();
    });

    it('answers false without an app directory', async () => {
      configuredAppDirectory = null;
      createBridge();

      expect(await bridge.install(false)).toBe(false);
      expect(startInstaller).not.toHaveBeenCalled();
    });

    it('answers false for an installer that does not start, keeping the ready update', async () => {
      startInstaller.mockImplementationOnce(async () => {
        throw new Error('powershell.exe ended with 1');
      });

      expect(await bridge.install(false)).toBe(false);
      expect(state).toEqual({
        release: newRelease(),
        runningDownload: null,
        readyUpdate: {
          appDirectory: newAppDirectory,
          keepJavaRuntime: true
        },
        relaunchRequested: false
      });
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
