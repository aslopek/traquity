const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const path = require('node:path');

jest.mock('../download/free-space.js', () => ({hasEnoughFreeSpace: jest.fn()}));

const {hasEnoughFreeSpace} = require('../download/free-space.js');
const {downloadedJavaDirectoryOf, inspectInstallation, isInside, resolveAppDirectory, updateDirectoriesOf} = require('./installation.js');

/** @import {InstallationFileSystem} from './installation.js' */

const hasEnoughFreeSpaceMock = /** @type {jest.Mock<typeof hasEnoughFreeSpace>} */ (/** @type {unknown} */ (hasEnoughFreeSpace));

describe('resolveAppDirectory', () => {
  it.each([
    ['win32', path.join('C:', 'Apps', 'TraQuity', 'TraQuity.exe'), path.join('C:', 'Apps', 'TraQuity')],
    ['linux', path.join('/', 'opt', 'traquity', 'traquity'), path.join('/', 'opt', 'traquity')],
    ['darwin', path.join('/', 'Applications', 'TraQuity.app', 'Contents', 'MacOS', 'TraQuity'),
      path.join('/', 'Applications', 'TraQuity.app')]
  ])('answers the directory holding the app on %s', (platform, executablePath, expected) => {
    expect(resolveAppDirectory(executablePath, /** @type {NodeJS.Platform} */ (platform))).toBe(expected);
  });

  it('answers null for an executable outside a macOS bundle', () => {
    expect(resolveAppDirectory(path.join('/', 'usr', 'local', 'bin', 'node'), 'darwin')).toBeNull();
  });

  it('answers null for any other platform', () => {
    expect(resolveAppDirectory(path.join('/', 'usr', 'bin', 'traquity'), 'freebsd')).toBeNull();
  });
});

describe('updateDirectoriesOf', () => {
  it('answers hidden siblings of the app directory', () => {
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
  ])('answers for %s', (_name, candidate, expected) => {
    expect(isInside(directory, candidate)).toBe(expected);
  });
});

describe('downloadedJavaDirectoryOf', () => {
  const runtimeDirectory = path.join('/', 'apps', 'TraQuity', 'java');

  it.each([
    ['java', path.join(runtimeDirectory, 'bin', 'java')],
    ['java.exe', path.join(runtimeDirectory, 'bin', 'java.exe')]
  ])('answers the directory holding bin/%s for a setting with a signature', (_name, javaPath) => {
    expect(downloadedJavaDirectoryOf({
      path: javaPath,
      signature: 'c2lnbmF0dXJl'
    })).toBe(runtimeDirectory);
  });

  it.each([
    ['without a signature', path.join(runtimeDirectory, 'bin', 'java'), null],
    ['without a path', null, 'c2lnbmF0dXJl'],
    ['whose runtime directory is not called java', path.join('/', 'home', 'user', 'jdk-25', 'bin', 'java'), 'c2lnbmF0dXJl'],
    ['whose binary does not lie in bin', path.join(runtimeDirectory, 'java'), 'c2lnbmF0dXJl'],
    ['whose binary is not java', path.join(runtimeDirectory, 'bin', 'javaw.exe'), 'c2lnbmF0dXJl']
  ])('answers null for a setting %s', (_name, javaPath, signature) => {
    expect(downloadedJavaDirectoryOf({
      path: javaPath,
      signature
    })).toBeNull();
  });

  it('answers null without a Java setting', () => {
    expect(downloadedJavaDirectoryOf(undefined)).toBeNull();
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

  beforeEach(() => {
    jest.clearAllMocks();
    existsSync.mockReturnValue(true);
    readdirSync.mockReturnValue([
      entry(appDirectory, 'TraQuity.exe'),
      entry(appDirectory, 'resources', false),
      entry(path.join(appDirectory, 'resources'), 'backend.jar'),
      entry(javaDirectory, 'java.exe'),
      entry(path.join(javaDirectory, 'bin'), 'java.dll')
    ]);
    lstatSync.mockReturnValue({size: 100});
    hasEnoughFreeSpaceMock.mockReturnValue(true);
    fileSystem = {existsSync, readdirSync, lstatSync, statfsSync};
  });

  it('answers the app directory, that a Java runtime exists and that the disk has room', () => {
    expect(inspectInstallation({appDirectory, javaDirectory, archiveSizeBytes: 50, fileSystem})).toEqual({
      appDirectory,
      javaRuntimeExists: true,
      enoughSpace: true
    });
    expect(existsSync.mock.calls).toEqual([[javaDirectory]]);
  });

  it('answers that no Java runtime exists', () => {
    existsSync.mockReturnValue(false);

    expect(inspectInstallation({appDirectory, javaDirectory, archiveSizeBytes: 50, fileSystem})).toEqual({
      appDirectory,
      javaRuntimeExists: false,
      enoughSpace: true
    });
  });

  it('answers that no Java runtime exists without a downloaded one, measuring every file', () => {
    expect(inspectInstallation({appDirectory, javaDirectory: null, archiveSizeBytes: 50, fileSystem})).toEqual({
      appDirectory,
      javaRuntimeExists: false,
      enoughSpace: true
    });
    expect(existsSync).not.toHaveBeenCalled();
    expect(lstatSync.mock.calls).toEqual([
      [path.join(appDirectory, 'TraQuity.exe')],
      [path.join(appDirectory, 'resources', 'backend.jar')],
      [path.join(javaDirectory, 'java.exe')],
      [path.join(javaDirectory, 'bin', 'java.dll')]
    ]);
  });

  it('answers that the disk has no room', () => {
    hasEnoughFreeSpaceMock.mockReturnValue(false);

    expect(inspectInstallation({appDirectory, javaDirectory, archiveSizeBytes: 50, fileSystem})).toEqual({
      appDirectory,
      javaRuntimeExists: true,
      enoughSpace: false
    });
  });

  it('measures the files outside the Java runtime', () => {
    inspectInstallation({appDirectory, javaDirectory, archiveSizeBytes: 50, fileSystem});

    expect(readdirSync.mock.calls).toEqual([[appDirectory, {
      recursive: true,
      withFileTypes: true
    }]]);
    expect(lstatSync.mock.calls).toEqual([
      [path.join(appDirectory, 'TraQuity.exe')],
      [path.join(appDirectory, 'resources', 'backend.jar')]
    ]);
  });

  it('asks the disk holding the app directory for (archive + measured files) * 1.5 bytes', () => {
    inspectInstallation({appDirectory, javaDirectory, archiveSizeBytes: 50, fileSystem});

    expect(hasEnoughFreeSpaceMock.mock.calls).toEqual([[path.join('/', 'apps'), 375, fileSystem]]);
    expect(hasEnoughFreeSpaceMock.mock.calls[0]?.[2]).toBe(fileSystem);
  });
});
