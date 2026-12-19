const path = require('node:path');
const {messageOf} = require('../download/error-message.js');

/**
 * Unpacks a verified release archive into a directory and locates the app directory in it.
 */

/** @typedef {{status: 'completed', appDirectory: string} | {status: 'failed', message: string}} UnpackResult */

/**
 * The subset of a child process this module touches.
 *
 * @typedef {Object} UnpackChildProcess
 * @property {((event: 'exit', listener: (code: number | null) => void) => void)
 *   & ((event: 'error', listener: (error: Error) => void) => void)} on
 */

/**
 * @typedef {Object} UnpackSpawnOptions
 * @property {'ignore'} stdio
 * @property {true} windowsHide
 * @property {AbortSignal} signal kills the child when it aborts
 */

/**
 * @typedef {Object} UnpackFileSystem
 * @property {(path: string, options: {recursive: true}) => unknown} mkdirSync
 * @property {(path: string, options: {withFileTypes: true}) => import('node:fs').Dirent[]} readdirSync
 * @property {(path: string) => boolean} existsSync
 */

/**
 * @typedef {Object} UnpackUpdateOptions
 * @property {string} archivePath
 * @property {string} targetDirectory
 * @property {NodeJS.Platform} platform
 * @property {string} tarPath absolute path of `tar`, used on every platform but macOS
 * @property {(command: string, args: string[], options: UnpackSpawnOptions) => UnpackChildProcess} spawn
 * @property {UnpackFileSystem} fileSystem
 * @property {AbortSignal} signal aborts the unpacking
 */

/** @type {string} */
const DITTO_PATH = '/usr/bin/ditto';

/**
 * Where the executable lies inside the app directory.
 *
 * @type {Partial<Record<NodeJS.Platform, string[]>>}
 */
const EXECUTABLE_SEGMENTS = {
  win32: ['TraQuity.exe'],
  linux: ['traquity'],
  darwin: ['Contents', 'MacOS', 'TraQuity']
};

/**
 * @param {UnpackUpdateOptions} options
 * @returns {Promise<void>}
 */
function extract(options) {
  const {archivePath, targetDirectory, platform, tarPath, spawn, signal} = options;
  const [command, args] = platform === 'darwin'
    ? [DITTO_PATH, ['-x', '-k', archivePath, targetDirectory]]
    : [tarPath, ['-xf', archivePath, '-C', targetDirectory]];

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: 'ignore',
      windowsHide: true,
      signal
    });
    child.on('error', reject);
    child.on('exit', code => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${path.basename(command)} ended with ${code ?? 'a signal'}`));
      }
    });
  });
}

/**
 * Unpacks the archive into `targetDirectory`, which then holds one directory: the app directory of the release. On macOS that is the
 * `TraQuity.app` inside it. Never throws.
 *
 * @param {UnpackUpdateOptions} options
 * @returns {Promise<UnpackResult>}
 */
async function unpackUpdate(options) {
  const {targetDirectory, platform, fileSystem} = options;

  try {
    fileSystem.mkdirSync(targetDirectory, {recursive: true});
    await extract(options);

    const directories = fileSystem.readdirSync(targetDirectory, {withFileTypes: true}).filter(entry => entry.isDirectory());
    if (directories.length !== 1 || directories[0] == null) {
      return {
        status: 'failed',
        message: `The archive unpacked into ${directories.length} directories instead of one`
      };
    }

    const unpacked = path.join(targetDirectory, directories[0].name);
    const appDirectory = platform === 'darwin' ? path.join(unpacked, 'TraQuity.app') : unpacked;
    const executable = path.join(appDirectory, ...(EXECUTABLE_SEGMENTS[platform] ?? []));
    if (!fileSystem.existsSync(executable)) {
      return {
        status: 'failed',
        message: `The archive does not hold ${executable}`
      };
    }

    return {
      status: 'completed',
      appDirectory
    };
  } catch (error) {
    return {
      status: 'failed',
      message: messageOf(error)
    };
  }
}

module.exports = {unpackUpdate};
