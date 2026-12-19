const path = require('node:path');
const {Readable} = require('node:stream');
const {pipeline} = require('node:stream/promises');
const {createByteCapTransform} = require('../download/byte-cap-transform.js');
const {cancelBody} = require('../download/cancel-body.js');
const {messageOf} = require('../download/error-message.js');
const {createProgressReporter} = require('../download/progress-reporter.js');

/**
 * Downloads a release archive into a target directory. The archive streams into `<name>.download` there and is renamed to `<name>` only
 * once it passed the integrity check and no abort came first, so an archive that did not pass never appears under its own name.
 */

/** @import {ReleaseArchive} from './release-lookup.js' */

/** @typedef {{status: 'completed', path: string} | {status: 'failed' | 'unverified', message: string}} UpdateDownloadResult */

/**
 * @typedef {Object} UpdateDownloadProgress
 * @property {'downloading' | 'verifying' | 'unpacking'} phase
 * @property {number} receivedBytes
 * @property {number | null} totalBytes null outside the downloading phase
 * @property {number} bytesPerSecond a rolling average over the last few seconds; 0 outside the downloading phase
 * @property {number | null} secondsRemaining null outside the downloading phase
 */

/**
 * The subset of a `fetch` `Response` this module requires.
 *
 * @typedef {Object} ArchiveResponse
 * @property {boolean} ok
 * @property {number} status
 * @property {string} url the redirect-resolved URL the response came from
 * @property {ReadableStream<Uint8Array> | null} body
 */

/**
 * @typedef {Object} UpdateDownloadFileSystem
 * @property {(path: string, options: import('node:fs').RmOptions) => void} rmSync
 * @property {(oldPath: string, newPath: string) => void} renameSync
 * @property {(path: string) => import('node:fs').WriteStream} createWriteStream
 */

/**
 * @typedef {Object} DownloadUpdateOptions
 * @property {ReleaseArchive} archive
 * @property {string} targetDirectory the directory the archive lands in
 * @property {(url: string, request: {signal: AbortSignal}) => Promise<ArchiveResponse>} fetch
 * @property {UpdateDownloadFileSystem} fileSystem
 * @property {() => number} now epoch milliseconds
 * @property {(progress: UpdateDownloadProgress) => void} onProgress
 * @property {(archivePath: string) => Promise<boolean>} verifyArchive whether the archive at `archivePath` passed the integrity check
 * @property {AbortSignal} signal aborts the transfer, and keeps an archive that passed the check from being renamed into place
 */

/** @type {string} */
const STAGING_SUFFIX = '.download';

/**
 * A virus scanner may still hold the fresh file; the retries wait that out. Node applies `maxRetries` only together with `recursive`.
 *
 * @satisfies {import('node:fs').RmOptions}
 */
const REMOVAL_OPTIONS = {
  recursive: true,
  force: true,
  maxRetries: 10,
  retryDelay: 200
};

/**
 * @param {DownloadUpdateOptions} options
 * @returns {Promise<UpdateDownloadResult>}
 */
async function downloadUpdate(options) {
  const {archive, targetDirectory, fetch, fileSystem, now, onProgress, verifyArchive, signal} = options;

  const stagingPath = path.join(targetDirectory, `${archive.name}${STAGING_SUFFIX}`);
  const finalPath = path.join(targetDirectory, archive.name);

  /**
   * @returns {void}
   */
  function removeStagingFile() {
    try {
      fileSystem.rmSync(stagingPath, REMOVAL_OPTIONS);
    } catch {
      // deliberately swallowed: the download has already ended for a reason of its own; the exception here is a symptom and not a root
      // cause
    }
  }

  try {
    const response = await fetch(archive.url, {signal});
    if (!response.ok || response.body == null) {
      await cancelBody(response.body);
      return {
        status: 'failed',
        message: `Failed to download ${archive.url}: HTTP ${response.status}`
      };
    }

    if (!response.url.startsWith('https://')) {
      await cancelBody(response.body);
      return {
        status: 'failed',
        message: `Refusing to follow ${archive.url} to ${response.url}`
      };
    }

    let receivedBytes = 0;
    const reporter = createProgressReporter({
      now,
      totalBytes: archive.sizeBytes,
      onProgress
    });

    const transform = createByteCapTransform({
      maxBytes: archive.sizeBytes,
      onChunk: chunk => {
        receivedBytes += chunk.length;
        reporter.addBytes(chunk.length);
      }
    });
    await pipeline(Readable.fromWeb(/** @type {import('node:stream/web').ReadableStream} */ (response.body)), transform,
      fileSystem.createWriteStream(stagingPath));
    reporter.flush();

    if (receivedBytes < archive.sizeBytes) {
      throw new Error(`Received ${receivedBytes} of ${archive.sizeBytes} bytes of ${archive.url}`);
    }

    onProgress({
      phase: 'verifying',
      receivedBytes: 0,
      totalBytes: null,
      bytesPerSecond: 0,
      secondsRemaining: null
    });

    if (!await verifyArchive(stagingPath)) {
      removeStagingFile();
      return {
        status: 'unverified',
        message: `${archive.name} did not pass the integrity check`
      };
    }

    if (signal.aborted) {
      throw new Error(`The download of ${archive.name} was aborted`);
    }

    fileSystem.renameSync(stagingPath, finalPath);
    return {status: 'completed', path: finalPath};
  } catch (error) {
    removeStagingFile();
    return {status: 'failed', message: messageOf(error)};
  }
}

module.exports = {downloadUpdate, REMOVAL_OPTIONS};
