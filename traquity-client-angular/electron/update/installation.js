const path = require('node:path');
const {hasEnoughFreeSpace} = require('../download/free-space.js');

/**
 * Locates the app directory and determines if the app can be updated.
 */

/**
 * @typedef {Object} UpdateInstallation
 * @property {string} appDirectory
 * @property {boolean} javaRuntimeExists whether the Java runtime managed by TraQuity exists
 * @property {boolean} enoughSpace whether the disk holding the app directory has enough space for the update
 */

/**
 * @typedef {Object} UpdateDirectories
 * @property {string} staging where the archive is downloaded to and unpacked
 * @property {string} previous where the current version is moved to during the update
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
 * @property {string | null} javaDirectory the directory of the Java runtime managed by TraQuity, `null` without it
 * @property {number} archiveSizeBytes
 * @property {InstallationFileSystem} fileSystem
 */

/**
 * Adds safety margin included in the calculation of the disk space an update needs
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
    // Levels from the executable up to its bundle: TraQuity.app/Contents/MacOS/TraQuity
    const bundleDepth = 3;
    let bundle = executablePath;

    for (let level = 0; level < bundleDepth; level++) {
      bundle = path.dirname(bundle);
    }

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
 * Reads the directory of the Java runtime managed by TraQuity.
 *
 * @param {JavaConfig} java
 * @returns {string | null} the runtime's directory, `null` for a picked or automatically resolved runtime and for no runtime at all
 */
function managedJavaDirectoryOf(java) {
  if (java?.path == null || java.signature == null) {
    return null;
  }
  // Up from the binary to the runtime: java/bin/java
  return path.dirname(path.dirname(java.path));
}

/**
 * @param {InspectInstallationOptions} options
 * @returns {UpdateInstallation}
 */
function inspectInstallation(options) {
  const {appDirectory, javaDirectory, archiveSizeBytes, fileSystem} = options;

  /** @type {import('node:fs').Dirent[]} */
  const entries = fileSystem.readdirSync(appDirectory, {
    recursive: true,
    withFileTypes: true
  });

  let installedBytes = 0;

  for (const entry of entries) {
    const entryPath = path.join(entry.parentPath, entry.name);
    const isInJavaRuntime = javaDirectory != null && isInside(javaDirectory, entryPath);

    if (entry.isFile() && !isInJavaRuntime) {
      installedBytes += fileSystem.lstatSync(entryPath).size;
    }
  }

  const requiredBytes = (archiveSizeBytes + installedBytes) * SPACE_FACTOR;

  return {
    appDirectory,
    javaRuntimeExists: javaDirectory != null && fileSystem.existsSync(javaDirectory),
    enoughSpace: hasEnoughFreeSpace(path.dirname(appDirectory), requiredBytes, fileSystem)
  };
}

module.exports = {
  resolveAppDirectory,
  updateDirectoriesOf,
  isInside,
  managedJavaDirectoryOf,
  inspectInstallation
};
