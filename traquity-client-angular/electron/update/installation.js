const path = require('node:path');
const {hasEnoughFreeSpace} = require('../download/free-space.js');

/**
 * Locates the app directory an update replaces and tells whether that installation can take an update.
 */

/**
 * @typedef {Object} UpdateInstallation
 * @property {string} appDirectory
 * @property {boolean} javaRuntimeExists whether the Java runtime TraQuity downloaded exists
 * @property {boolean} enoughSpace whether the disk holding the app directory has room for the update
 */

/**
 * @typedef {Object} UpdateDirectories
 * @property {string} staging where the archive is downloaded and unpacked, beside the app directory
 * @property {string} previous where the current version waits while the new one is moved in, beside the app directory
 */

/** @import {FreeSpaceFileSystem} from '../download/free-space.js' */
/** @import {JavaConfig} from '../config/config-schema.js' */

/**
 * @typedef {FreeSpaceFileSystem & {
 *   existsSync: (path: string) => boolean,
 *   readdirSync: (path: string, options: {recursive: true, withFileTypes: true}) => import('node:fs').Dirent[],
 *   lstatSync: (path: string) => {size: number}
 * }} InstallationFileSystem
 */

/**
 * @typedef {Object} InspectInstallationOptions
 * @property {string} appDirectory
 * @property {string | null} javaDirectory the directory of the Java runtime TraQuity downloaded, `null` without one
 * @property {number} archiveSizeBytes
 * @property {InstallationFileSystem} fileSystem
 */

/**
 * The names a downloaded runtime's Java binary can have.
 *
 * @type {string[]}
 */
const JAVA_BINARY_NAMES = ['java', 'java.exe'];

/**
 * Adds a 50% margin to the room an update needs: the archive plus the installed version, which stands in for the unpacked one.
 *
 * @type {number}
 */
const SPACE_FACTOR = 1.5;

/**
 * @param {string} executablePath
 * @param {NodeJS.Platform} platform
 * @returns {string | null} the directory holding the running app, `null` where an update cannot replace it
 */
function resolveAppDirectory(executablePath, platform) {
  if (platform === 'win32' || platform === 'linux') {
    return path.dirname(executablePath);
  }
  if (platform === 'darwin') {
    const bundle = path.dirname(path.dirname(path.dirname(executablePath)));
    return bundle.endsWith('.app') ? bundle : null;
  }
  return null;
}

/**
 * @param {string} appDirectory
 * @returns {UpdateDirectories}
 */
function updateDirectoriesOf(appDirectory) {
  const parent = path.dirname(appDirectory);
  const name = path.basename(appDirectory);
  return {
    staging: path.join(parent, `.${name}.update`),
    previous: path.join(parent, `.${name}.previous`)
  };
}

/**
 * @param {string} directory
 * @param {string} candidate
 * @returns {boolean} whether `candidate` is `directory` or lies below it
 */
function isInside(directory, candidate) {
  const relative = path.relative(directory, candidate);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

/**
 * Reads the directory of the Java runtime TraQuity downloaded off the Java setting. Only a setting with the download's signature names
 * one, and only as a directory called `java` that holds the binary in `bin`.
 *
 * @param {JavaConfig} java
 * @returns {string | null} the runtime's directory, `null` for a picked or automatically resolved runtime and for no runtime at all
 */
function downloadedJavaDirectoryOf(java) {
  if (java?.path == null || java.signature == null) {
    return null;
  }
  const binDirectory = path.dirname(java.path);
  const runtimeDirectory = path.dirname(binDirectory);
  const isDownloadLayout = JAVA_BINARY_NAMES.includes(path.basename(java.path))
    && path.basename(binDirectory) === 'bin'
    && path.basename(runtimeDirectory) === 'java';
  return isDownloadLayout ? runtimeDirectory : null;
}

/**
 * @param {InspectInstallationOptions} options
 * @returns {UpdateInstallation}
 */
function inspectInstallation(options) {
  const {appDirectory, javaDirectory, archiveSizeBytes, fileSystem} = options;

  let installedBytes = 0;
  for (const entry of fileSystem.readdirSync(appDirectory, {recursive: true, withFileTypes: true})) {
    const entryPath = path.join(entry.parentPath, entry.name);
    if (entry.isFile() && (javaDirectory == null || !isInside(javaDirectory, entryPath))) {
      installedBytes += fileSystem.lstatSync(entryPath).size;
    }
  }

  return {
    appDirectory,
    javaRuntimeExists: javaDirectory != null && fileSystem.existsSync(javaDirectory),
    enoughSpace: hasEnoughFreeSpace(path.dirname(appDirectory), (archiveSizeBytes + installedBytes) * SPACE_FACTOR, fileSystem)
  };
}

module.exports = {resolveAppDirectory, updateDirectoriesOf, isInside, downloadedJavaDirectoryOf, inspectInstallation};
