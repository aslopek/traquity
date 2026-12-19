const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const path = require('node:path');

jest.mock('../download/error-message.js', () => ({messageOf: jest.fn()}));
jest.mock('../fs/removal-options.js', () => ({
  REMOVAL_OPTIONS: {
    recursive: true,
    force: true
  }
}));

const {messageOf} = require('../download/error-message.js');
const {prepareUpdate} = require('./prepare-update.js');

/** @import {PrepareUpdateFileSystem, PrepareUpdateOptions} from './prepare-update.js' */

const messageOfMock = /** @type {jest.Mock<typeof messageOf>} */ (/** @type {unknown} */ (messageOf));

describe('prepareUpdate', () => {
  const stagingDirectory = path.join('/', 'apps', '.TraQuity.update');
  const previousDirectory = path.join('/', 'apps', '.TraQuity.previous');
  const archivePath = path.join(stagingDirectory, 'traquity-1.8.0-windows-x64.zip');
  const unpackedDirectory = path.join(stagingDirectory, 'unpacked');
  const appDirectory = path.join(unpackedDirectory, 'TraQuity-win32-x64');

  const rmSync = jest.fn(/** @type {PrepareUpdateFileSystem['rmSync']} */ (() => undefined));
  const mkdirSync = jest.fn(/** @type {PrepareUpdateFileSystem['mkdirSync']} */ (() => undefined));
  /** @type {jest.Mock<PrepareUpdateOptions['download']>} */
  const download = jest.fn();
  /** @type {jest.Mock<PrepareUpdateOptions['unpack']>} */
  const unpack = jest.fn();
  const onProgress = jest.fn(/** @type {PrepareUpdateOptions['onProgress']} */ (() => undefined));

  /** @type {import('node:fs').RmOptions} */
  let removal;

  /**
   * @returns {ReturnType<typeof prepareUpdate>}
   */
  function prepare() {
    return prepareUpdate({
      stagingDirectory,
      previousDirectory,
      download,
      unpack,
      onProgress,
      fileSystem: {
        rmSync,
        mkdirSync
      }
    });
  }

  beforeEach(() => {
    jest.clearAllMocks();
    rmSync.mockReset();
    mkdirSync.mockReset();

    removal = {
      recursive: true,
      force: true
    };

    download.mockResolvedValue({
      status: 'completed',
      path: archivePath
    });

    unpack.mockResolvedValue({
      status: 'completed',
      appDirectory
    });

    messageOfMock.mockReturnValue('the message');
  });

  it('downloads into a fresh staging directory, unpacks beside the archive and keeps the staging directory', async () => {
    await expect(prepare()).resolves.toEqual({
      status: 'ready',
      appDirectory
    });

    expect(rmSync.mock.calls).toEqual([
      [stagingDirectory, removal],
      [previousDirectory, removal]
    ]);
    expect(mkdirSync.mock.calls).toEqual([[stagingDirectory, {recursive: true}]]);
    expect(download.mock.calls).toEqual([[stagingDirectory]]);
    expect(unpack.mock.calls).toEqual([[archivePath, unpackedDirectory]]);
  });

  it('reports the unpacking phase with empty progress figures', async () => {
    await prepare();

    expect(onProgress.mock.calls).toEqual([[{
      phase: 'unpacking',
      receivedBytes: 0,
      totalBytes: null,
      bytesPerSecond: 0,
      secondsRemaining: null
    }]]);
  });

  it.each(/** @type {const} */ ([
    'failed',
    'unverified'
  ]))('returns a %s download with its message and deletes the staging directory', async (status) => {
    download.mockResolvedValue({
      status,
      message: 'the reason'
    });

    await expect(prepare()).resolves.toEqual({
      status,
      message: 'the reason'
    });

    expect(rmSync.mock.calls).toEqual([
      [stagingDirectory, removal],
      [previousDirectory, removal],
      [stagingDirectory, removal]
    ]);
    expect(unpack).not.toHaveBeenCalled();
    expect(onProgress).not.toHaveBeenCalled();
  });

  it('returns unpackFailed for a failed unpacking and deletes the staging directory', async () => {
    unpack.mockResolvedValue({
      status: 'failed',
      message: 'tar ended with 1'
    });

    await expect(prepare()).resolves.toEqual({
      status: 'unpackFailed',
      message: 'tar ended with 1'
    });

    expect(rmSync.mock.calls).toEqual([
      [stagingDirectory, removal],
      [previousDirectory, removal],
      [stagingDirectory, removal]
    ]);
  });

  it('returns failed for a staging directory that cannot be prepared without starting the download', async () => {
    const error = new Error('EACCES');
    mkdirSync.mockImplementation(() => {
      throw error;
    });

    await expect(prepare()).resolves.toEqual({
      status: 'failed',
      message: 'the message'
    });

    expect(messageOfMock.mock.calls).toEqual([[error]]);
    expect(download).not.toHaveBeenCalled();
  });

  describe('with a failed download', () => {
    beforeEach(() => {
      download.mockResolvedValue({
        status: 'failed',
        message: 'the reason'
      });
    });

    it('keeps its returned result when deleting the staging directory fails', async () => {
      rmSync.mockImplementationOnce(() => undefined).mockImplementationOnce(() => undefined).mockImplementationOnce(() => {
        throw new Error('EBUSY');
      });

      await expect(prepare()).resolves.toEqual({
        status: 'failed',
        message: 'the reason'
      });
    });
  });
});
