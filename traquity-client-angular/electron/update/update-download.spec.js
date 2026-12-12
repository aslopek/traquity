const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const path = require('node:path');
const {Transform, Writable} = require('node:stream');

jest.mock('../download/byte-cap-transform.js', () => ({createByteCapTransform: jest.fn()}));
jest.mock('../download/cancel-body.js', () => ({cancelBody: jest.fn()}));
jest.mock('../download/error-message.js', () => ({messageOf: jest.fn()}));
jest.mock('../download/progress-reporter.js', () => ({createProgressReporter: jest.fn()}));

const {createByteCapTransform} = require('../download/byte-cap-transform.js');
const {cancelBody} = require('../download/cancel-body.js');
const {messageOf} = require('../download/error-message.js');
const {createProgressReporter} = require('../download/progress-reporter.js');
const {downloadUpdate} = require('./update-download.js');

/** @import {ArchiveResponse, DownloadUpdateOptions, UpdateDownloadFileSystem, UpdateDownloadProgress} from './update-download.js' */
/** @import {ReleaseArchive} from './release-lookup.js' */
/** @import {ProgressReporter} from '../download/progress-reporter.js' */

const cancelBodyMock = /** @type {jest.Mock<(body: ReadableStream<Uint8Array> | null) => Promise<void>>} */
  (/** @type {unknown} */ (cancelBody));
const createByteCapTransformMock = /** @type {jest.Mock<typeof createByteCapTransform>} */
  (/** @type {unknown} */ (createByteCapTransform));
const messageOfMock = /** @type {jest.Mock<typeof messageOf>} */ (/** @type {unknown} */ (messageOf));
const createProgressReporterMock = /** @type {jest.Mock<typeof createProgressReporter>} */
  (/** @type {unknown} */ (createProgressReporter));

/**
 * @param {Buffer[]} chunks
 * @returns {ReadableStream<Uint8Array>}
 */
function streamOf(chunks) {
  return new ReadableStream({
    start(controller) {
      chunks.forEach(chunk => controller.enqueue(chunk));
      controller.close();
    }
  });
}

/**
 * @param {Error} [error]
 * @returns {import('node:fs').WriteStream}
 */
function stubWriteStream(error) {
  const writable = new Writable({
    write(_chunk, _encoding, callback) {
      callback(error);
    }
  });
  return /** @type {import('node:fs').WriteStream} */ (/** @type {unknown} */ (writable));
}

/**
 * @param {(chunk: Buffer) => void} onChunk
 * @param {Error} [error]
 * @returns {Transform}
 */
function stubByteCapTransform(onChunk, error) {
  return new Transform({
    transform(chunk, _encoding, callback) {
      if (error != null) {
        callback(error);
        return;
      }
      onChunk(chunk);
      callback(null, chunk);
    }
  });
}

describe('downloadUpdate', () => {
  const targetDirectory = 'D:\\downloads';
  const url = 'https://github.com/aslopek/traquity/releases/download/1.6.0/traquity-1.6.0-windows-x64.zip';
  const stagingPath = path.join(targetDirectory, 'traquity-1.6.0-windows-x64.zip.download');
  const finalPath = path.join(targetDirectory, 'traquity-1.6.0-windows-x64.zip');

  /** @type {jest.Mock<DownloadUpdateOptions['fetch']>} */
  const fetch = jest.fn();
  const rmSync = jest.fn(/** @type {UpdateDownloadFileSystem['rmSync']} */ (() => undefined));
  const renameSync = jest.fn(/** @type {UpdateDownloadFileSystem['renameSync']} */ (() => undefined));
  const createWriteStream = jest.fn(/** @type {UpdateDownloadFileSystem['createWriteStream']} */ (() => stubWriteStream()));
  const onProgress = jest.fn(/** @type {(progress: UpdateDownloadProgress) => void} */ (() => undefined));
  /** @type {jest.Mock<DownloadUpdateOptions['verifyArchive']>} */
  const verifyArchive = jest.fn();
  const now = jest.fn(() => 0);
  const addBytes = jest.fn(/** @type {ProgressReporter['addBytes']} */ (() => undefined));
  const flush = jest.fn(/** @type {ProgressReporter['flush']} */ (() => undefined));

  /** @type {Buffer} */
  let archiveBytes;
  /** @type {ReleaseArchive} */
  let archive;
  /** @type {AbortController} */
  let controller;
  /** @type {DownloadUpdateOptions} */
  let options;

  /**
   * @param {Partial<ArchiveResponse>} response
   * @returns {void}
   */
  function answerWith(response) {
    fetch.mockResolvedValue({
      ok: true,
      status: 200,
      url,
      body: streamOf([archiveBytes]),
      ...response
    });
  }

  beforeEach(() => {
    jest.clearAllMocks();
    archiveBytes = Buffer.from('the release archive');
    archive = {name: 'traquity-1.6.0-windows-x64.zip', sizeBytes: archiveBytes.length, url};
    controller = new AbortController();

    answerWith({});
    rmSync.mockImplementation(() => undefined);
    renameSync.mockImplementation(() => undefined);
    createWriteStream.mockImplementation(() => stubWriteStream());
    verifyArchive.mockResolvedValue(true);
    onProgress.mockImplementation(() => undefined);
    flush.mockImplementation(() => undefined);
    createByteCapTransformMock.mockImplementation(({onChunk}) => stubByteCapTransform(onChunk));
    createProgressReporterMock.mockReturnValue({addBytes, flush});
    messageOfMock.mockReturnValue('the reason');

    options = {
      archive,
      targetDirectory,
      fetch,
      fileSystem: {rmSync, renameSync, createWriteStream},
      now,
      onProgress,
      verifyArchive,
      signal: controller.signal
    };
  });

  it('completes, staging the archive and renaming it into place once it passed the check', async () => {
    await expect(downloadUpdate(options)).resolves.toEqual({status: 'completed', path: finalPath});

    expect(createWriteStream.mock.calls).toEqual([[stagingPath]]);
    expect(verifyArchive.mock.calls).toEqual([[stagingPath]]);
    expect(renameSync.mock.calls).toEqual([[stagingPath, finalPath]]);
    expect(rmSync).not.toHaveBeenCalled();
  });

  it('fetches exactly the archive\'s URL, abortable by the given signal', async () => {
    await downloadUpdate(options);

    expect(fetch.mock.calls).toEqual([[url, {signal: controller.signal}]]);
    expect(fetch.mock.calls[0]?.[1].signal).toBe(controller.signal);
  });

  it('caps the stream at the archive\'s exact size', async () => {
    await downloadUpdate(options);

    expect(createByteCapTransformMock.mock.calls).toEqual([[{maxBytes: 19, onChunk: expect.any(Function)}]]);
  });

  it('reports each chunk to a progress reporter sized to the archive and flushes it, then reports the check', async () => {
    await downloadUpdate(options);

    expect(createProgressReporterMock.mock.calls).toEqual([[{now, totalBytes: 19, onProgress}]]);
    expect(addBytes.mock.calls).toEqual([[19]]);
    expect(flush).toHaveBeenCalledTimes(1);
    expect(flush).toHaveBeenCalledWith();
    expect(onProgress.mock.calls).toEqual([[{
      phase: 'verifying',
      receivedBytes: 0,
      totalBytes: null,
      bytesPerSecond: 0,
      secondsRemaining: null
    }]]);
  });

  it('flushes the progress reporter before reporting the check', async () => {
    /** @type {string[]} */
    const calls = [];
    flush.mockImplementation(() => {
      calls.push('flush()');
    });
    onProgress.mockImplementation(progress => {
      calls.push(`onProgress(${progress.phase})`);
    });

    await downloadUpdate(options);

    expect(calls).toEqual(['flush()', 'onProgress(verifying)']);
  });

  it('fails on a non-ok answer, writing nothing and cancelling its body', async () => {
    const body = streamOf([Buffer.from('error page')]);
    answerWith({
      ok: false,
      status: 503,
      body
    });

    await expect(downloadUpdate(options)).resolves.toEqual({
      status: 'failed',
      message: `Failed to download ${url}: HTTP 503`
    });

    expect(cancelBodyMock.mock.calls).toEqual([[body]]);
    expect(cancelBodyMock.mock.calls[0]?.[0]).toBe(body);
    expect(createWriteStream).not.toHaveBeenCalled();
    expect(renameSync).not.toHaveBeenCalled();
  });

  it('fails a redirect that left https, writing nothing and cancelling the body', async () => {
    const body = streamOf([archiveBytes]);
    answerWith({
      url: 'http://objects.example.com/traquity-1.6.0-windows-x64.zip',
      body
    });

    await expect(downloadUpdate(options)).resolves.toEqual({
      status: 'failed',
      message: `Refusing to follow ${url} to http://objects.example.com/traquity-1.6.0-windows-x64.zip`
    });
    expect(cancelBodyMock.mock.calls).toEqual([[body]]);
    expect(cancelBodyMock.mock.calls[0]?.[0]).toBe(body);
    expect(createWriteStream).not.toHaveBeenCalled();
  });

  it('fails when the byte cap ends the stream, removing the staging file', async () => {
    createByteCapTransformMock.mockImplementation(({onChunk}) => stubByteCapTransform(onChunk, new Error('Stream exceeded 19 bytes')));

    await expect(downloadUpdate(options)).resolves.toEqual({
      status: 'failed',
      message: 'the reason'
    });

    expect(messageOfMock.mock.calls).toEqual([[new Error('Stream exceeded 19 bytes')]]);
    expect(rmSync.mock.calls).toEqual([[stagingPath, {recursive: true, force: true, maxRetries: 10, retryDelay: 200}]]);
    expect(verifyArchive).not.toHaveBeenCalled();
    expect(renameSync).not.toHaveBeenCalled();
  });

  it('fails a body one byte short of the archive\'s size, removing the staging file', async () => {
    answerWith({body: streamOf([archiveBytes.subarray(1)])});

    await expect(downloadUpdate(options)).resolves.toEqual({
      status: 'failed',
      message: 'the reason'
    });

    expect(messageOfMock.mock.calls).toEqual([[new Error(`Received 18 of 19 bytes of ${url}`)]]);
    expect(rmSync.mock.calls).toEqual([[stagingPath, {recursive: true, force: true, maxRetries: 10, retryDelay: 200}]]);
    expect(verifyArchive).not.toHaveBeenCalled();
    expect(renameSync).not.toHaveBeenCalled();
  });

  describe('for an archive that did not pass the check', () => {
    beforeEach(() => {
      verifyArchive.mockResolvedValue(false);
    });

    it('answers unverified, removing the staging file', async () => {
      await expect(downloadUpdate(options)).resolves.toEqual({
        status: 'unverified',
        message: 'traquity-1.6.0-windows-x64.zip did not pass the integrity check'
      });
      expect(rmSync.mock.calls).toEqual([[stagingPath, {recursive: true, force: true, maxRetries: 10, retryDelay: 200}]]);
      expect(renameSync).not.toHaveBeenCalled();
    });

    it('answers unverified when the staging file cannot be removed', async () => {
      rmSync.mockImplementation(() => {
        throw new Error('EBUSY: resource busy or locked');
      });

      await expect(downloadUpdate(options)).resolves.toEqual({
        status: 'unverified',
        message: 'traquity-1.6.0-windows-x64.zip did not pass the integrity check'
      });
    });
  });

  it('fails when aborted during the check, removing the staging file of an archive that passed', async () => {
    verifyArchive.mockImplementation(() => {
      controller.abort();
      return Promise.resolve(true);
    });

    await expect(downloadUpdate(options)).resolves.toEqual({status: 'failed', message: 'the reason'});
    expect(messageOfMock.mock.calls).toEqual([[new Error('The download of traquity-1.6.0-windows-x64.zip was aborted')]]);
    expect(rmSync.mock.calls).toEqual([[stagingPath, {recursive: true, force: true, maxRetries: 10, retryDelay: 200}]]);
    expect(renameSync).not.toHaveBeenCalled();
  });

  it('fails when the rename is refused, removing the staging file', async () => {
    renameSync.mockImplementation(() => {
      throw new Error('EPERM: operation not permitted, rename');
    });

    await expect(downloadUpdate(options)).resolves.toEqual({status: 'failed', message: 'the reason'});
    expect(messageOfMock.mock.calls).toEqual([[new Error('EPERM: operation not permitted, rename')]]);
    expect(rmSync.mock.calls).toEqual([[stagingPath, {recursive: true, force: true, maxRetries: 10, retryDelay: 200}]]);
  });

  it('fails when the write side rejects, removing the staging file', async () => {
    createWriteStream.mockImplementation(() => stubWriteStream(new Error('ENOSPC: no space left on device')));

    await expect(downloadUpdate(options)).resolves.toEqual({status: 'failed', message: 'the reason'});
    expect(messageOfMock.mock.calls).toEqual([[new Error('ENOSPC: no space left on device')]]);
    expect(rmSync.mock.calls).toEqual([[stagingPath, {recursive: true, force: true, maxRetries: 10, retryDelay: 200}]]);
    expect(renameSync).not.toHaveBeenCalled();
  });

  it('fails on a rejected request', async () => {
    fetch.mockRejectedValue(new TypeError('fetch failed'));

    await expect(downloadUpdate(options)).resolves.toEqual({status: 'failed', message: 'the reason'});
    expect(messageOfMock.mock.calls).toEqual([[new TypeError('fetch failed')]]);
  });
});
