const {createTrustedChannels} = require('./trusted-channels.js');
const {keepJavaRuntimeSchema} = require('./ipc-schema.js');

/** @import {IpcMainLike} from './trusted-channels.js' */
/** @import {Release, ReleaseArchive, ReleaseLookup} from '../update/release-lookup.js' */
/** @import {UpdateDownloadProgress} from '../update/update-download.js' */
/** @import {UpdateDirectories, UpdateInstallation} from '../update/installation.js' */
/** @import {InstallRequest} from '../update/update-installer.js' */
/** @import {PreparedUpdate} from '../update/prepare-update.js' */

/**
 * Registers the `update:*` IPC channels. The one argument any channel takes is the boolean `update:download` gets: it picks one of two
 * fixed behaviors, never a path. The release and the unpacked update are kept in the bridge's state, and every other directory follows
 * from the app directory the bridge is given, so nothing the update reads, writes or replaces comes from the renderer.
 * `update:downloadProgress` is the one push this module makes into the renderer.
 *
 * A TLS-overridden environment registers none of these channels. Every channel is registered behind `isTrustedSender`.
 */

/**
 * The newer release as the renderer sees it.
 *
 * @typedef {Object} AvailableUpdate
 * @property {string} version
 * @property {string} notes the release notes as Markdown
 * @property {number | null} archiveSizeBytes the size of the archive for the running platform, `null` if the release has none
 * @property {string} platform `process.platform`
 * @property {string} arch `process.arch`
 */

/** @typedef {{status: PreparedUpdate['status']}} UpdateDownloadOutcome */

/**
 * The one member `update:download` needs off the main window.
 *
 * @typedef {Object} UpdateProgressWindowLike
 * @property {{send: (channel: string, progress: UpdateDownloadProgress) => void}} webContents
 */

/**
 * What the bridge keeps between calls.
 *
 * @typedef {Object} UpdateBridgeState
 * @property {Release | null} release the newer release the last lookup found
 * @property {Promise<PreparedUpdate> | null} runningDownload the download, check and unpacking of the update
 * @property {{appDirectory: string, keepJavaRuntime: boolean} | null} readyUpdate the unpacked update: its app directory, and whether the
 *   Java runtime survives it
 * @property {boolean} relaunchRequested whether the new version starts once the update is installed
 */

/**
 * @typedef {Object} UpdateBridgeOptions
 * @property {UpdateBridgeState} state
 * @property {AbortController} abortController its signal goes to every request and download; `stop` aborts it
 * @property {IpcMainLike} ipcMain
 * @property {(signal: AbortSignal) => Promise<ReleaseLookup>} lookUpRelease
 * @property {string | null} appDirectory the directory an update replaces, `null` where there is none
 * @property {() => string | null} downloadedJavaDirectory the directory of the Java runtime TraQuity downloaded, `null` without one; asked
 *   anew on every use
 * @property {(appDirectory: string) => UpdateDirectories} updateDirectoriesOf
 * @property {(appDirectory: string, javaDirectory: string | null, archiveSizeBytes: number) => UpdateInstallation} inspectInstallation
 * @property {(tag: string, archive: ReleaseArchive, directories: UpdateDirectories, onProgress: (progress: UpdateDownloadProgress) => void,
 *   signal: AbortSignal) => Promise<PreparedUpdate>} prepareUpdate
 * @property {(request: InstallRequest) => Promise<void>} startInstaller
 * @property {() => void} quit
 * @property {(milliseconds: number) => Promise<void>} delay
 * @property {string} platform
 * @property {string} arch
 * @property {() => UpdateProgressWindowLike | null} getMainWindow
 * @property {boolean} tlsOverridden
 * @property {(event: unknown) => boolean} isTrustedSender whether an IPC event's sender may be served at all
 * @property {(message: string) => void} log
 */

/**
 * @typedef {Object} UpdateBridge
 * @property {() => void} register
 * @property {(relaunch: boolean) => Promise<boolean>} install starts the installation of an unpacked update, which starts the new version
 *   if `relaunch` is set or `update:restart` asked for it. Resolves to whether an installation started.
 * @property {() => Promise<void>} stop aborts every request and a running download, and waits for the download to end, at most
 *   `STOP_TIMEOUT_MILLIS`
 */

/** @type {string} */
const LOG_PREFIX = '[update]';

/** @type {number} */
const STOP_TIMEOUT_MILLIS = 10_000;

/**
 * @param {UpdateBridgeOptions} options
 * @returns {UpdateBridge}
 */
function createUpdateBridge(options) {
  const {
    state,
    abortController,
    ipcMain,
    lookUpRelease,
    appDirectory,
    downloadedJavaDirectory,
    updateDirectoriesOf,
    inspectInstallation,
    prepareUpdate,
    startInstaller,
    quit,
    delay,
    platform,
    arch,
    getMainWindow,
    tlsOverridden,
    isTrustedSender,
    log
  } = options;

  const {handle, on} = createTrustedChannels({ipcMain, isTrustedSender});

  /**
   * @returns {void}
   */
  function register() {
    if (tlsOverridden) {
      return;
    }

    handle('update:getAvailable', /** @returns {Promise<AvailableUpdate | null>} */ async () => {
      const lookup = await lookUpRelease(abortController.signal);
      if (lookup.status === 'failed') {
        log(`${LOG_PREFIX} ${lookup.message}`);
        return null;
      }

      if (lookup.status === 'current') {
        return null;
      }

      const release = lookup.release;
      state.release = release;
      return {
        version: release.tag,
        notes: release.notes,
        archiveSizeBytes: release.archive?.sizeBytes ?? null,
        platform,
        arch
      };
    });

    handle('update:getInstallation', /** @returns {UpdateInstallation | null} */ () => {
      const archive = state.release?.archive;
      if (archive == null || appDirectory == null) {
        return null;
      }

      try {
        return inspectInstallation(appDirectory, downloadedJavaDirectory(), archive.sizeBytes);
      } catch (error) {
        log(`${LOG_PREFIX} the installation could not be inspected: ${error instanceof Error ? error.message : String(error)}`);
        return null;
      }
    });

    handle('update:download', /** @returns {Promise<UpdateDownloadOutcome>} */ async (_event, keepJavaRuntime) => {
      const parsedKeep = keepJavaRuntimeSchema.safeParse(keepJavaRuntime);
      if (!parsedKeep.success) {
        throw new Error('Invalid keepJavaRuntime argument for update:download');
      }

      const release = state.release;
      const archive = release?.archive;

      if (state.runningDownload != null) {
        throw new Error('An update download is already running');
      }

      if (state.readyUpdate != null) {
        throw new Error('An update is already ready to install');
      }

      if (release == null || archive == null || appDirectory == null) {
        throw new Error('There is no update to download or no app directory to install it into');
      }

      if (!inspectInstallation(appDirectory, downloadedJavaDirectory(), archive.sizeBytes).enoughSpace) {
        throw new Error('There is not enough free space for the update');
      }

      const update = prepareUpdate(release.tag, archive, updateDirectoriesOf(appDirectory), progress => {
        getMainWindow()?.webContents.send('update:downloadProgress', progress);
      }, abortController.signal);
      state.runningDownload = update;

      try {
        const result = await update;
        if (result.status === 'ready') {
          state.readyUpdate = {
            appDirectory: result.appDirectory,
            keepJavaRuntime: parsedKeep.data
          };
        } else {
          log(`${LOG_PREFIX} the update to ${release.tag} ended ${result.status}: ${result.message}`);
        }
        return {status: result.status};
      } finally {
        state.runningDownload = null;
      }
    });

    on('update:restart', () => {
      if (state.readyUpdate == null) {
        return;
      }
      state.relaunchRequested = true;
      quit();
    });
  }

  /**
   * @returns {Promise<void>}
   */
  async function stop() {
    abortController.abort();
    if (state.runningDownload != null) {
      await Promise.race([state.runningDownload, delay(STOP_TIMEOUT_MILLIS)]);
    }
  }

  /**
   * @param {boolean} relaunch
   * @returns {Promise<boolean>}
   */
  async function install(relaunch) {
    const {readyUpdate} = state;
    if (readyUpdate == null || appDirectory == null) {
      return false;
    }

    const {staging, previous} = updateDirectoriesOf(appDirectory);
    try {
      await startInstaller({
        appDirectory,
        newAppDirectory: readyUpdate.appDirectory,
        stagingDirectory: staging,
        previousDirectory: previous,
        javaDirectory: downloadedJavaDirectory(),
        keepJavaRuntime: readyUpdate.keepJavaRuntime,
        relaunch: relaunch || state.relaunchRequested
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      log(`${LOG_PREFIX} the installation of ${state.release?.tag ?? 'the update'} did not start: ${reason}`);
      return false;
    }

    state.readyUpdate = null;
    return true;
  }

  return {register, install, stop};
}

module.exports = {createUpdateBridge};
