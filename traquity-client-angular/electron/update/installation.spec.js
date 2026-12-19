const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const path = require('node:path');

jest.mock('../download/free-space.js', () => ({hasEnoughFreeSpace: jest.fn()}));

const {hasEnoughFreeSpace} = require('../download/free-space.js');
const {managedJavaDirectoryOf, inspectInstallation, isInside, resolveAppDirectory, updateDirectoriesOf} = require('./installation.js');

/** @import {InspectInstallationOptions, InstallationFileSystem} from './installation.js' */

const hasEnoughFreeSpaceMock = /** @type {jest.Mock<typeof hasEnoughFreeSpace>} */ (/** @type {unknown} */ (hasEnoughFreeSpace));

describe('resolveAppDirectory', () => {
  it.each([
    ['win32', path.join('C:', 'Apps', 'TraQuity', 'TraQuity.exe'), path.join('C:', 'Apps', 'TraQuity')],
    ['linux', path.join('/', 'opt', 'traquity', 'traquity'), path.join('/', 'opt', 'traquity')],
    ['darwin', path.join('/', 'Applications', 'TraQuity.app', 'Contents', 'MacOS', 'TraQuity'), path.join('/', 'Applications', 'TraQuity.app')]
  ])('returns the directory holding the app on %s', (platform, executablePath, expected) => {
    expect(resolveAppDirectory(executablePath, /** @type {NodeJS.Platform} */ (platform))).toBe(expected);
  });

  it('returns null for an executable outside a macOS bundle', () => {
    expect(resolveAppDirectory(path.join('/', 'usr', 'local', 'bin', 'node'), 'darwin')).toBeNull();
  });

  it('return null for any other platform', () => {
    expect(resolveAppDirectory(path.join('/', 'usr', 'bin', 'traquity'), 'freebsd')).toBeNull();
  });
});

describe('updateDirectoriesOf', () => {
  it('returns the staging and previous directories of the app directory', () => {
    expect(updateDirectoriesOf(path.join('/', 'apps', 'TraQuity'))).toEqual({
      staging: path.join('/', 'apps', '.TraQuity.update'),
      previous: path.join('/', 'apps', '.TraQuity.previous')
    });
  });
});

describe('isInside', () => {
  const directory = path.join('/', 'apps', 'TraQuity');

  it.each([
    ['the directory itself', directory, true],
    ['a path below it', path.join(directory, 'java', 'bin'), true],
    ['a sibling', path.join('/', 'apps', 'java'), false],
    ['a sibling sharing its name as a prefix', path.join('/', 'apps', 'TraQuity-java'), false],
    ['its parent', path.join('/', 'apps'), false]
  ])('returns for %s', (_name, candidate, expected) => {
    expect(isInside(directory, candidate)).toBe(expected);
  });
});

describe('managedJavaDirectoryOf', () => {
  const runtimeDirectory = path.join('/', 'apps', 'TraQuity', 'java');

  it.each([
    ['java', path.join(runtimeDirectory, 'bin', 'java')],
    ['java.exe', path.join(runtimeDirectory, 'bin', 'java.exe')]
  ])('returns the directory holding bin/%s for a setting with a signature', (_name, javaPath) => {
    expect(managedJavaDirectoryOf({
      path: javaPath,
      signature: 'c2lnbmF0dXJl'
    })).toBe(runtimeDirectory);
  });

  it('returns null for a setting without a signature', () => {
    expect(managedJavaDirectoryOf({
      path: path.join(runtimeDirectory, 'bin', 'java'),
      signature: null
    })).toBeNull();
  });

  it('returns null for a setting without a path', () => {
    expect(managedJavaDirectoryOf({
      path: null,
      signature: 'c2lnbmF0dXJl'
    })).toBeNull();
  });

  it('returns null without a Java setting', () => {
    expect(managedJavaDirectoryOf(undefined)).toBeNull();
  });
});

describe('inspectInstallation', () => {
  const appDirectory = path.join('/', 'apps', 'TraQuity');
  const javaDirectory = path.join(appDirectory, 'java');

  /** @param {string} directory @param {string} name @param {boolean} [isFile] */
  function entry(directory, name, isFile = true) {
    return /** @type {import('node:fs').Dirent} */ (/** @type {unknown} */ ({
      parentPath: directory,
      name,
      isFile: () => isFile
    }));
  }

  const existsSync = jest.fn(/** @type {InstallationFileSystem['existsSync']} */ (() => true));
  const readdirSync = jest.fn(/** @type {InstallationFileSystem['readdirSync']} */ (() => []));
  const lstatSync = jest.fn(/** @type {InstallationFileSystem['lstatSync']} */ (() => ({size: 0})));
  const statfsSync = jest.fn(/** @type {InstallationFileSystem['statfsSync']} */ (() => ({
    bavail: 1,
    bsize: 1
  })));

  /** @type {InstallationFileSystem} */
  let fileSystem;

  /** @type {InspectInstallationOptions} */
  let options;

  beforeEach(() => {
    jest.clearAllMocks();
    existsSync.mockReturnValue(true);

    readdirSync.mockReturnValue([
      entry(appDirectory, 'TraQuity.exe'),
      entry(appDirectory, 'resources', false),
      entry(path.join(appDirectory, 'resources'), 'backend.jar'),
      entry(javaDirectory, 'release'),
      entry(path.join(javaDirectory, 'bin'), 'java.exe')
    ]);

    lstatSync.mockReturnValue({size: 100});
    hasEnoughFreeSpaceMock.mockReturnValue(true);

    fileSystem = {
      existsSync,
      readdirSync,
      lstatSync,
      statfsSync
    };

    options = {
      appDirectory,
      javaDirectory,
      archiveSizeBytes: 50,
      fileSystem
    };
  });

  it('returns the app directory, that a Java runtime exists and that the disk has room', () => {
    expect(inspectInstallation(options)).toEqual({
      appDirectory,
      javaRuntimeExists: true,
      enoughSpace: true
    });

    expect(existsSync.mock.calls).toEqual([[javaDirectory]]);
  });

  it('returns that no Java runtime exists',() => {
    existsSync.mockReturnValue(false);

    expect(inspectInstallation(options)).toEqual({
      appDirectory,
      javaRuntimeExists: false,
      enoughSpace: true
    });
  });

  it('returns that no Java runtime exists without a managed one, measuring every file', () => {
    options.javaDirectory = null;

    expect(inspectInstallation(options)).toEqual({
      appDirectory,
      javaRuntimeExists: false,
      enoughSpace: true
    });

    expect(existsSync).not.toHaveBeenCalled();

    expect(lstatSync.mock.calls).toEqual([
      [path.join(appDirectory, 'TraQuity.exe')],
      [path.join(appDirectory, 'resources', 'backend.jar')],
      [path.join(javaDirectory, 'release')],
      [path.join(javaDirectory, 'bin', 'java.exe')]
    ]);
  });

  it('returns that the disk has no room', () => {
    hasEnoughFreeSpaceMock.mockReturnValue(false);

    expect(inspectInstallation(options)).toEqual({
      appDirectory,
      javaRuntimeExists: true,
      enoughSpace: false
    });
  });

  it('measures the files outside the Java runtime', () => {
    inspectInstallation(options);

    expect(readdirSync.mock.calls).toEqual([[appDirectory, {
      recursive: true,
      withFileTypes: true
    }]]);

    expect(lstatSync.mock.calls).toEqual([
      [path.join(appDirectory, 'TraQuity.exe')],
      [path.join(appDirectory, 'resources', 'backend.jar')]
    ]);
  });

  it('checks if the disk holding the app has enough free space for updating the app', () => {
    inspectInstallation(options);

    // (50 archive bytes + 2 measured files * 100 bytes) * 1.5 = 375
    expect(hasEnoughFreeSpaceMock.mock.calls).toEqual([[path.join('/', 'apps'), 375, fileSystem]]);
    expect(hasEnoughFreeSpaceMock.mock.calls[0]?.[2]).toBe(fileSystem);
  });
});
