const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const path = require('node:path');

jest.mock('../download/error-message.js', () => ({messageOf: jest.fn()}));

const {messageOf} = require('../download/error-message.js');
const {unpackUpdate} = require('./unpack-update.js');

/** @import {UnpackChildProcess, UnpackFileSystem, UnpackUpdateOptions} from './unpack-update.js' */

const messageOfMock = /** @type {jest.Mock<typeof messageOf>} */ (/** @type {unknown} */ (messageOf));

describe('unpackUpdate', () => {
  const archivePath = path.join('/', 'apps', '.TraQuity.update', 'traquity-1.8.0.zip');
  const targetDirectory = path.join('/', 'apps', '.TraQuity.update', 'unpacked');
  const tarPath = path.join('/', 'usr', 'bin', 'tar');

  /** @type {Array<(code: number | null) => void>} */
  let exitListeners;
  /** @type {Array<(error: Error) => void>} */
  let errorListeners;

  const spawn = jest.fn(/** @type {UnpackUpdateOptions['spawn']} */ (() => {
    return {
      on: /** @type {UnpackChildProcess['on']} */ ((/** @type {string} */ event, /** @type {never} */ listener) => {
        (event === 'exit' ? exitListeners : errorListeners).push(listener);
      })
    };
  }));

  const mkdirSync = jest.fn(/** @type {UnpackFileSystem['mkdirSync']} */ (() => undefined));
  const readdirSync = jest.fn(/** @type {UnpackFileSystem['readdirSync']} */ (() => []));
  const existsSync = jest.fn(/** @type {UnpackFileSystem['existsSync']} */ (() => true));

  /** @type {AbortController} */
  let abortController;

  /**
   * @param {string} name
   * @param {boolean} [isDirectory]
   * @returns {import('node:fs').Dirent}
   */
  function entry(name, isDirectory = true) {
    return /** @type {import('node:fs').Dirent} */ (/** @type {unknown} */ ({
      name,
      isDirectory: () => isDirectory
    }));
  }

  /**
   * @param {NodeJS.Platform} platform
   * @returns {ReturnType<typeof unpackUpdate>}
   */
  function unpack(platform) {
    return unpackUpdate({
      archivePath,
      targetDirectory,
      platform,
      tarPath,
      spawn,
      fileSystem: {
        mkdirSync,
        readdirSync,
        existsSync
      },
      signal: abortController.signal
    });
  }

  /**
   * Lets `unpackUpdate` reach its spawn, then ends the child.
   *
   * @param {number | null} code
   * @returns {Promise<void>}
   */
  async function exitWith(code) {
    await Promise.resolve();
    exitListeners.forEach(listener => listener(code));
  }

  /**
   * Lets `unpackUpdate` reach its spawn, then fails the child.
   *
   * @param {Error} error
   * @returns {Promise<void>}
   */
  async function failWith(error) {
    await Promise.resolve();
    errorListeners.forEach(listener => listener(error));
  }

  beforeEach(() => {
    jest.clearAllMocks();
    exitListeners = [];
    errorListeners = [];
    abortController = new AbortController();
    readdirSync.mockReturnValue([entry('TraQuity-win32-x64')]);
    existsSync.mockReturnValue(true);
    messageOfMock.mockReturnValue('the message');
  });

  it('unpacks a zip with tar and returns the directory it holds on Windows', async () => {
    const result = unpack('win32');
    await exitWith(0);

    await expect(result).resolves.toEqual({
      status: 'completed',
      appDirectory: path.join(targetDirectory, 'TraQuity-win32-x64')
    });

    expect(mkdirSync.mock.calls).toEqual([[targetDirectory, {recursive: true}]]);

    expect(spawn.mock.calls).toEqual([[tarPath, ['-xf', archivePath, '-C', targetDirectory], {
      stdio: 'ignore',
      windowsHide: true,
      signal: abortController.signal
    }]]);

    expect(readdirSync.mock.calls).toEqual([[targetDirectory, {withFileTypes: true}]]);

    expect(existsSync.mock.calls).toEqual([[path.join(targetDirectory, 'TraQuity-win32-x64', 'TraQuity.exe')]]);
  });

  it('passes its abort signal to the spawned process', async () => {
    const result = unpack('win32');
    await exitWith(0);
    await result;

    expect(spawn).toHaveBeenCalledTimes(1);
    const [, , spawnOptions] = /** @type {Parameters<UnpackUpdateOptions['spawn']>} */ (spawn.mock.calls[0]);
    expect(spawnOptions.signal).toBe(abortController.signal);
  });

  it('unpacks with tar and returns the directory it holds on Linux', async () => {
    readdirSync.mockReturnValue([entry('TraQuity-linux-x64')]);

    const result = unpack('linux');
    await exitWith(0);

    await expect(result).resolves.toEqual({
      status: 'completed',
      appDirectory: path.join(targetDirectory, 'TraQuity-linux-x64')
    });

    expect(spawn.mock.calls).toEqual([[tarPath, ['-xf', archivePath, '-C', targetDirectory], {
      stdio: 'ignore',
      windowsHide: true,
      signal: abortController.signal
    }]]);

    expect(existsSync.mock.calls).toEqual([[path.join(targetDirectory, 'TraQuity-linux-x64', 'traquity')]]);
  });

  it('unpacks with ditto and returns the bundle inside the directory it holds on macOS', async () => {
    readdirSync.mockReturnValue([entry('TraQuity-darwin-arm64')]);

    const result = unpack('darwin');
    await exitWith(0);

    await expect(result).resolves.toEqual({
      status: 'completed',
      appDirectory: path.join(targetDirectory, 'TraQuity-darwin-arm64', 'TraQuity.app')
    });

    expect(spawn.mock.calls).toEqual([['/usr/bin/ditto', ['-x', '-k', archivePath, targetDirectory], {
      stdio: 'ignore',
      windowsHide: true,
      signal: abortController.signal
    }]]);

    expect(existsSync.mock.calls).toEqual([
      [path.join(targetDirectory, 'TraQuity-darwin-arm64', 'TraQuity.app', 'Contents', 'MacOS', 'TraQuity')]
    ]);
  });

  it('fails for a non-zero exit code', async () => {
    const result = unpack('win32');
    await exitWith(1);

    await expect(result).resolves.toEqual({
      status: 'failed',
      message: 'the message'
    });

    expect(messageOfMock.mock.calls).toEqual([[new Error('tar ended with 1')]]);
    expect(readdirSync).not.toHaveBeenCalled();
  });

  it('fails for an exit by signal', async () => {
    const result = unpack('win32');
    await exitWith(null);

    await expect(result).resolves.toEqual({
      status: 'failed',
      message: 'the message'
    });

    expect(messageOfMock.mock.calls).toEqual([[new Error('tar ended with an unknown signal')]]);
  });

  it('fails for a child process that reports an error, such as an aborted one', async () => {
    const error = new Error('The operation was aborted');

    const result = unpack('win32');
    await failWith(error);

    await expect(result).resolves.toEqual({
      status: 'failed',
      message: 'the message'
    });

    expect(messageOfMock.mock.calls).toEqual([[error]]);
    expect(readdirSync).not.toHaveBeenCalled();
  });

  it('fails for an archive that holds no directory', async () => {
    readdirSync.mockReturnValue([entry('stray.txt', false)]);

    const result = unpack('win32');
    await exitWith(0);

    await expect(result).resolves.toEqual({
      status: 'failed',
      message: 'The archive unpacked into 0 directories instead of one'
    });
  });

  it('fails for an archive that holds two directories', async () => {
    readdirSync.mockReturnValue([entry('one'), entry('two')]);

    const result = unpack('win32');
    await exitWith(0);

    await expect(result).resolves.toEqual({
      status: 'failed',
      message: 'The archive unpacked into 2 directories instead of one'
    });
  });

  it('fails for an archive whose app directory lacks the executable', async () => {
    existsSync.mockReturnValue(false);

    const result = unpack('win32');
    await exitWith(0);

    await expect(result).resolves.toEqual({
      status: 'failed',
      message: `The archive does not hold ${path.join(targetDirectory, 'TraQuity-win32-x64', 'TraQuity.exe')}`
    });
  });

  it('fails for a target directory that cannot be created', async () => {
    const error = new Error('EACCES');
    mkdirSync.mockImplementationOnce(() => {
      throw error;
    });

    await expect(unpack('win32')).resolves.toEqual({
      status: 'failed',
      message: 'the message'
    });

    expect(messageOfMock.mock.calls).toEqual([[error]]);
    expect(spawn).not.toHaveBeenCalled();
  });
});
