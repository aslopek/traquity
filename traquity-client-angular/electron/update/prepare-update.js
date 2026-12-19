const path = require('node:path');
const {messageOf} = require('../download/error-message.js');
const {REMOVAL_OPTIONS} = require('./update-download.js');

/**
 * Downloads, verifies and unpacks a release archive into a staging directory.
 */

/** @import {UpdateDownloadProgress, UpdateDownloadResult} from './update-download.js' */
/** @import {UnpackResult} from './unpack-update.js' */

/**
 * `ready` leaves the staging directory in place, holding the archive and the unpacked update. Every other status leaves nothing behind.
 *
 * @typedef {{status: 'ready', appDirectory: string} | {status: 'failed' | 'unverified' | 'unpackFailed', message: string}} PreparedUpdate
 */

/**
 * @typedef {Object} PrepareUpdateFileSystem
 * @property {(path: string, options: import('node:fs').RmOptions) => void} rmSync
 * @property {(path: string, options: {recursive: true}) => unknown} mkdirSync
 */

/**
 * @typedef {Object} PrepareUpdateOptions
 * @property {string} stagingDirectory emptied, then holds the archive and its unpacked content
 * @property {string} previousDirectory deleted, as a leftover of an earlier run may sit there
 * @property {(targetDirectory: string) => Promise<UpdateDownloadResult>} download
 * @property {(archivePath: string, targetDirectory: string) => Promise<UnpackResult>} unpack
 * @property {(progress: UpdateDownloadProgress) => void} onProgress
 * @property {PrepareUpdateFileSystem} fileSystem
 */

/** @type {string} */
const UNPACKED_DIRECTORY = 'unpacked';

/**
 * @param {PrepareUpdateOptions} options
 * @returns {Promise<PreparedUpdate>}
 */
async function prepareUpdate(options) {
  const {stagingDirectory, previousDirectory, download, unpack, onProgress, fileSystem} = options;

  /**
   * @returns {void}
   */
  function removeStagingDirectory() {
    try {
      fileSystem.rmSync(stagingDirectory, REMOVAL_OPTIONS);
    } catch {
      // deliberately swallowed: the update has already ended for a reason of its own; the exception here is a symptom and not a root
      // cause
    }
  }

  try {
    fileSystem.rmSync(stagingDirectory, REMOVAL_OPTIONS);
    fileSystem.rmSync(previousDirectory, REMOVAL_OPTIONS);
    fileSystem.mkdirSync(stagingDirectory, {recursive: true});
  } catch (error) {
    return {
      status: 'failed',
      message: messageOf(error)
    };
  }

  const downloaded = await download(stagingDirectory);
  if (downloaded.status !== 'completed') {
    removeStagingDirectory();
    return downloaded;
  }

  onProgress({
    phase: 'unpacking',
    receivedBytes: 0,
    totalBytes: null,
    bytesPerSecond: 0,
    secondsRemaining: null
  });

  const unpacked = await unpack(downloaded.path, path.join(stagingDirectory, UNPACKED_DIRECTORY));
  if (unpacked.status !== 'completed') {
    removeStagingDirectory();
    return {
      status: 'unpackFailed',
      message: unpacked.message
    };
  }

  return {
    status: 'ready',
    appDirectory: unpacked.appDirectory
  };
}

module.exports = {prepareUpdate};
