const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const path = require('node:path');

jest.mock('./installation.js', () => ({isInside: jest.fn()}));

const {isInside} = require('./installation.js');
const {installArguments, startInstaller} = require('./update-installer.js');

/** @import {InstallRequest, InstallerChildProcess, InstallerFileSystem, InstallerOptions} from './update-installer.js' */

const isInsideMock = /** @type {jest.Mock<typeof isInside>} */ (/** @type {unknown} */ (isInside));

describe('update installer', () => {
  const appDirectory = path.join('/', 'apps', 'TraQuity');
  const stagingDirectory = path.join('/', 'apps', '.TraQuity.update');
  const previousDirectory = path.join('/', 'apps', '.TraQuity.previous');
  const newAppDirectory = path.join(stagingDirectory, 'unpacked', 'TraQuity');
  const insideJava = path.join(appDirectory, 'java');
  const outsideJava = path.join('/', 'apps', 'java');
  const scriptDirectory = path.join('/', 'asar', 'update');
  const executablePath = path.join(appDirectory, 'traquity');
  const workingDirectory = path.join('/', 'home', 'user');
  const logPath = path.join('/', 'home', 'user', 'traquity.log');

  const readFileSync = jest.fn(/** @type {InstallerFileSystem['readFileSync']} */ (() => Buffer.alloc(0)));
  const writeFileSync = jest.fn(/** @type {InstallerFileSystem['writeFileSync']} */ (() => undefined));
  const unref = jest.fn(() => undefined);

  /** @type {Array<(code: number | null) => void>} */
  let exitListeners;
  /** @type {Array<(error: Error) => void>} */
  let errorListeners;
  /** @type {Array<(chunk: Buffer) => void>} */
  let stderrListeners;

  const spawn = jest.fn(/** @type {InstallerOptions['spawn']} */ (() => {
    /** @type {InstallerChildProcess} */
    const child = {
      unref,
      on: /** @type {InstallerChildProcess['on']} */ ((/** @type {string} */ event, /** @type {never} */ listener) => {
        (event === 'exit' ? exitListeners : errorListeners).push(listener);
      }),
      stderr: {
        on: (_event, listener) => {
          stderrListeners.push(listener);
        }
      }
    };
    return child;
  }));

  /** @type {Buffer} */
  let scriptBytes;
  /** @type {InstallRequest} */
  let request;
  /** @type {InstallerOptions} */
  let options;

  beforeEach(() => {
    jest.clearAllMocks();
    exitListeners = [];
    errorListeners = [];
    stderrListeners = [];
    scriptBytes = Buffer.from('script');
    readFileSync.mockReturnValue(scriptBytes);
    isInsideMock.mockReturnValue(true);
    request = {
      appDirectory,
      newAppDirectory,
      stagingDirectory,
      previousDirectory,
      javaDirectory: insideJava,
      keepJavaRuntime: false,
      relaunch: false
    };
    options = {
      platform: 'linux',
      pid: 4711,
      executablePath,
      workingDirectory,
      logPath,
      scriptDirectory,
      systemRoot: path.join('C:', 'Windows'),
      fileSystem: {readFileSync, writeFileSync},
      spawn
    };
  });

  describe('installArguments', () => {
    it('moves nothing for a Java runtime inside the app directory that is not kept', () => {
      expect(installArguments(request, options)).toEqual([
        '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, '', '', '', logPath, workingDirectory
      ]);
      expect(isInsideMock.mock.calls).toEqual([[appDirectory, insideJava]]);
    });

    it('moves a kept Java runtime inside the app directory back from the previous directory', () => {
      request.keepJavaRuntime = true;

      expect(installArguments(request, options)).toEqual([
        '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, path.join(previousDirectory, 'java'), insideJava, '', logPath,
        workingDirectory
      ]);
    });

    describe('for a Java runtime outside the app directory', () => {
      beforeEach(() => {
        request.javaDirectory = outsideJava;
        isInsideMock.mockReturnValue(false);
      });

      it('deletes it when it is not kept', () => {
        expect(installArguments(request, options)).toEqual([
          '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, '', '', outsideJava, logPath, workingDirectory
        ]);
      });

      it('leaves it alone when it is kept', () => {
        request.keepJavaRuntime = true;

        expect(installArguments(request, options)).toEqual([
          '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, '', '', '', logPath, workingDirectory
        ]);
      });
    });

    describe('without a downloaded Java runtime', () => {
      beforeEach(() => {
        request.javaDirectory = null;
      });

      it('touches no Java directory', () => {
        expect(installArguments(request, options)).toEqual([
          '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, '', '', '', logPath, workingDirectory
        ]);
        expect(isInsideMock).not.toHaveBeenCalled();
      });

      it('touches no Java directory when asked to keep one', () => {
        request.keepJavaRuntime = true;

        expect(installArguments(request, options)).toEqual([
          '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, '', '', '', logPath, workingDirectory
        ]);
      });
    });

    describe('with a relaunch', () => {
      beforeEach(() => {
        request.relaunch = true;
      });

      it('launches the executable on Linux', () => {
        expect(installArguments(request, options)).toEqual([
          '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, '', '', '', logPath, workingDirectory, executablePath
        ]);
      });

      it('launches the bundle through open on macOS', () => {
        options.platform = 'darwin';

        expect(installArguments(request, options)).toEqual([
          '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, '', '', '', logPath, workingDirectory, '/usr/bin/open',
          appDirectory
        ]);
      });

      it('launches the executable on Windows', () => {
        options.platform = 'win32';

        expect(installArguments(request, options)).toEqual([
          '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, '', '', '', logPath, workingDirectory, executablePath
        ]);
      });
    });

    it('passes an empty launch argument on Windows without a relaunch', () => {
      options.platform = 'win32';

      expect(installArguments(request, options)).toEqual([
        '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, '', '', '', logPath, workingDirectory, ''
      ]);
    });
  });

  describe('startInstaller', () => {
    it('copies the shell script into the staging directory and runs it detached with sh on Linux', async () => {
      await startInstaller(request, options);

      expect(readFileSync.mock.calls).toEqual([[path.join(scriptDirectory, 'install-update.sh')]]);
      expect(writeFileSync.mock.calls).toEqual([[path.join(stagingDirectory, 'install-update.sh'), scriptBytes]]);
      expect(spawn.mock.calls).toEqual([['/bin/sh', [
        path.join(stagingDirectory, 'install-update.sh'),
        '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, '', '', '', logPath, workingDirectory
      ], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
        cwd: path.join('/', 'apps')
      }]]);
    });

    it('runs the shell script with sh on macOS', async () => {
      options.platform = 'darwin';

      await startInstaller(request, options);

      expect(spawn.mock.calls).toEqual([['/bin/sh', [
        path.join(stagingDirectory, 'install-update.sh'),
        '4711', appDirectory, newAppDirectory, previousDirectory, stagingDirectory, '', '', '', logPath, workingDirectory
      ], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
        cwd: path.join('/', 'apps')
      }]]);
    });

    it('lets the script outlive this process', async () => {
      await startInstaller(request, options);

      expect(unref.mock.calls).toEqual([[]]);
    });

    describe('on Windows', () => {
      const powerShell = path.join('C:', 'Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
      const scriptPath = path.join(stagingDirectory, 'install-update.ps1');
      const apps = path.join('/', 'apps');

      beforeEach(() => {
        options.platform = 'win32';
      });

      it('copies the PowerShell script into the staging directory and starts it through a relay PowerShell', async () => {
        const started = startInstaller(request, options);
        exitListeners.forEach(listener => listener(0));
        await started;

        expect(readFileSync.mock.calls).toEqual([[path.join(scriptDirectory, 'install-update.ps1')]]);
        expect(writeFileSync.mock.calls).toEqual([[scriptPath, scriptBytes]]);
        const command = `$ProgressPreference = 'SilentlyContinue'; try { Start-Process -FilePath '${powerShell}' -WorkingDirectory '${apps}'`
          + ` -WindowStyle Hidden -ArgumentList @('"-NoProfile"', '"-NonInteractive"', '"-ExecutionPolicy"', '"Bypass"', '"-File"',`
          + ` '"${scriptPath}"', '"4711"', '"${appDirectory}"', '"${newAppDirectory}"', '"${previousDirectory}"',`
          + ` '"${stagingDirectory}"', '""', '""', '""', '"${logPath}"', '"${workingDirectory}"', '""')`
          + ' -ErrorAction Stop } catch { $message = [Text.Encoding]::UTF8.GetBytes($_.Exception.Message);'
          + ' [Console]::OpenStandardError().Write($message, 0, $message.Length); exit 1 }';
        expect(spawn.mock.calls).toEqual([[
          powerShell,
          [
            '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
            '-EncodedCommand', Buffer.from(command, 'utf16le').toString('base64')
          ],
          {
            detached: false,
            stdio: ['ignore', 'ignore', 'pipe'],
            windowsHide: true,
            cwd: apps
          }
        ]]);
        expect(unref).not.toHaveBeenCalled();
      });

      it('quotes an argument holding quotes, apostrophes and a trailing backslash', async () => {
        options.workingDirectory = 'C:\\Users\\O\'Brien "x"\\';

        const started = startInstaller(request, options);
        exitListeners.forEach(listener => listener(0));
        await started;

        const command = `$ProgressPreference = 'SilentlyContinue'; try { Start-Process -FilePath '${powerShell}' -WorkingDirectory '${apps}'`
          + ` -WindowStyle Hidden -ArgumentList @('"-NoProfile"', '"-NonInteractive"', '"-ExecutionPolicy"', '"Bypass"', '"-File"',`
          + ` '"${scriptPath}"', '"4711"', '"${appDirectory}"', '"${newAppDirectory}"', '"${previousDirectory}"',`
          + ` '"${stagingDirectory}"', '""', '""', '""', '"${logPath}"', '"C:\\Users\\O''Brien \\"x\\"\\\\"', '""')`
          + ' -ErrorAction Stop } catch { $message = [Text.Encoding]::UTF8.GetBytes($_.Exception.Message);'
          + ' [Console]::OpenStandardError().Write($message, 0, $message.Length); exit 1 }';
        expect(spawn.mock.calls).toEqual([[
          powerShell,
          [
            '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass',
            '-EncodedCommand', Buffer.from(command, 'utf16le').toString('base64')
          ],
          {
            detached: false,
            stdio: ['ignore', 'ignore', 'pipe'],
            windowsHide: true,
            cwd: apps
          }
        ]]);
      });

      it('waits for the relay to exit', async () => {
        let settled = false;
        void startInstaller(request, options).then(() => {
          settled = true;
        });
        await new Promise(resolve => setImmediate(resolve));

        expect(settled).toBe(false);
      });

      it('rejects once the relay exits with an error code', async () => {
        const started = startInstaller(request, options);
        exitListeners.forEach(listener => listener(1));

        await expect(started).rejects.toThrow(new Error('powershell.exe ended with 1'));
      });

      it('rejects with what the relay wrote to stderr', async () => {
        const started = startInstaller(request, options);
        stderrListeners.forEach(listener => listener(Buffer.from('Das System kann die ', 'utf8')));
        stderrListeners.forEach(listener => listener(Buffer.from('Datei nicht finden.\r\n', 'utf8')));
        exitListeners.forEach(listener => listener(1));

        await expect(started).rejects.toThrow(new Error('powershell.exe ended with 1: Das System kann die Datei nicht finden.'));
      });

      it('keeps at most 2000 characters of stderr', async () => {
        const started = startInstaller(request, options);
        stderrListeners.forEach(listener => listener(Buffer.from('x'.repeat(2_500), 'utf8')));
        exitListeners.forEach(listener => listener(1));

        await expect(started).rejects.toThrow(new Error(`powershell.exe ended with 1: ${'x'.repeat(2_000)}`));
      });

      it('rejects once the relay ends by a signal', async () => {
        const started = startInstaller(request, options);
        exitListeners.forEach(listener => listener(null));

        await expect(started).rejects.toThrow('powershell.exe ended with a signal');
      });

      it('rejects once the relay fails to start', async () => {
        const started = startInstaller(request, options);
        errorListeners.forEach(listener => listener(new Error('spawn ENOENT')));

        await expect(started).rejects.toThrow('spawn ENOENT');
      });
    });
  });
});
