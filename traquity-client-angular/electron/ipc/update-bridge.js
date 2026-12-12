const {createTrustedChannels} = require('./trusted-channels.js');

/** @import {IpcMainLike} from './trusted-channels.js' */
/** @import {Release, ReleaseArchive, ReleaseLookup} from '../update/release-lookup.js' */
/** @import {UpdateDownloadProgress, UpdateDownloadResult} from '../update/update-download.js' */
/** @import {UpdateDialogs} from '../window/update-dialogs.js' */

/**
 * Registers the `update:*` IPC channels. No channel takes an argument: the release, the folder and the downloaded archive are kept in the
 * bridge's state, so nothing the download reads or writes comes from the renderer. `update:downloadProgress` is the one push this module
 * makes into the renderer.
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

/** @typedef {{status: 'picked' | 'cancelled'} | {status: 'insufficientSpace', folder: string}} UpdateFolderOutcome */

/** @typedef {{status: 'completed' | 'failed' | 'unverified'}} UpdateDownloadOutcome */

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
 * @property {string | null} folder the folder picked for the next download
 * @property {string | null} downloadedPath the archive the last completed download placed
 * @property {Promise<UpdateDownloadResult> | null} runningDownload
 */

/**
 * @typedef {Object} UpdateBridgeOptions
 * @property {UpdateBridgeState} state
 * @property {AbortController} abortController its signal goes to every request and download; `stop` aborts it
 * @property {IpcMainLike} ipcMain
 * @property {(signal: AbortSignal) => Promise<ReleaseLookup>} lookUpRelease
 * @property {(tag: string, archive: ReleaseArchive, targetDirectory: string, onProgress: (progress: UpdateDownloadProgress) => void,
 *   signal: AbortSignal) => Promise<UpdateDownloadResult>} downloadUpdate
 * @property {UpdateDialogs} updateDialogs
 * @property {(directory: string, requiredBytes: number) => boolean} hasEnoughFreeSpace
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
 * @property {() => boolean} isDownloading whether a download runs that `stop` has not aborted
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
    downloadUpdate,
    updateDialogs,
    hasEnoughFreeSpace,
    delay,
    platform,
    arch,
    getMainWindow,
    tlsOverridden,
    isTrustedSender,
    log
  } = options;

  const {handle} = createTrustedChannels({ipcMain, isTrustedSender});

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

    handle('update:pickFolder', /** @returns {Promise<UpdateFolderOutcome>} */ async () => {
      const release = state.release;
      const archive = release?.archive;

      if (release == null || archive == null) {
        throw new Error('There is no update archive to download');
      }

      if (state.runningDownload != null) {
        throw new Error('An update download is already running');
      }

      state.folder = null;
      const picked = await updateDialogs.pickDownloadDirectory(release.tag);

      if (picked == null) {
        return {status: 'cancelled'};
      }

      if (!hasEnoughFreeSpace(picked, archive.sizeBytes)) {
        return {status: 'insufficientSpace', folder: picked};
      }

      state.folder = picked;
      return {status: 'picked'};
    });

    handle('update:download', /** @returns {Promise<UpdateDownloadOutcome>} */ async () => {
      const {release, folder} = state;
      const archive = release?.archive;

      if (state.runningDownload != null) {
        throw new Error('An update download is already running');
      }

      if (release == null || archive == null || folder == null) {
        throw new Error('There is no folder picked for the update download');
      }

      const download = downloadUpdate(release.tag, archive, folder, progress => {
        getMainWindow()?.webContents.send('update:downloadProgress', progress);
      }, abortController.signal);
      state.runningDownload = download;
      state.folder = null;

      try {
        const result = await download;
        if (result.status === 'completed') {
          state.downloadedPath = result.path;
        } else {
          log(`${LOG_PREFIX} the download of ${archive.name} ended ${result.status}: ${result.message}`);
        }
        return {status: result.status};
      } finally {
        state.runningDownload = null;
      }
    });

    handle('update:showInFolder', () => {
      if (state.downloadedPath != null) {
        updateDialogs.showInFolder(state.downloadedPath);
      }
    });
  }

  /**
   * @returns {boolean}
   */
  function isDownloading() {
    return state.runningDownload != null && !abortController.signal.aborted;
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

  return {register, isDownloading, stop};
}

module.exports = {createUpdateBridge};
