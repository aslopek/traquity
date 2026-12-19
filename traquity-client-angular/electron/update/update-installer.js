const path = require('node:path');
const {isInside} = require('./installation.js');

/**
 * Starts the script that swaps the app directory once the running process has exited.
 */

/**
 * @typedef {Object} InstallRequest
 * @property {string} appDirectory the directory the new version replaces
 * @property {string} newAppDirectory the app directory of the new version
 * @property {string} stagingDirectory holds the new version, and the script while it runs
 * @property {string} previousDirectory holds the replaced version during the swap
 * @property {string | null} javaDirectory the directory of the Java runtime managed by TraQuity, `null` without one
 * @property {boolean} keepJavaRuntime whether that runtime survives the update
 * @property {boolean} relaunch whether the new version starts after the swap
 */

/**
 * The subset of a child process this module touches.
 *
 * @typedef {Object} InstallerChildProcess
 * @property {() => void} unref
 * @property {((event: 'exit', listener: (code: number | null) => void) => void)
 *   & ((event: 'error', listener: (error: Error) => void) => void)} on
 * @property {{on: (event: 'data', listener: (chunk: Buffer) => void) => void} | null} stderr `null` unless piped
 */

/**
 * @typedef {Object} InstallerSpawnOptions
 * @property {boolean} detached
 * @property {'ignore' | ['ignore', 'ignore', 'pipe']} stdio
 * @property {true} windowsHide
 * @property {string} cwd
 */

/**
 * @typedef {Object} InstallerFileSystem
 * @property {(path: string) => Buffer} readFileSync
 * @property {(path: string, data: Buffer) => void} writeFileSync
 */

/**
 * @typedef {Object} InstallerOptions
 * @property {NodeJS.Platform} platform
 * @property {number} pid the process the script waits for
 * @property {string} executablePath the running executable, which the new version replaces at the same path
 * @property {string} workingDirectory where the new version starts
 * @property {string} logPath the log file the script appends its outcome to
 * @property {string} scriptDirectory the directory holding `install-update.sh` and `install-update.ps1`
 * @property {string} systemRoot the Windows directory
 * @property {InstallerFileSystem} fileSystem
 * @property {(command: string, args: string[], options: InstallerSpawnOptions) => InstallerChildProcess} spawn
 */

/**
 * @param {InstallRequest} request
 * @param {InstallerOptions} options
 * @returns {string[]} the arguments of the install script, in the order its header lists them
 */
function installArguments(request, options) {
  const {appDirectory, newAppDirectory, stagingDirectory, previousDirectory, javaDirectory, keepJavaRuntime, relaunch} = request;
  const {platform, pid, executablePath, workingDirectory, logPath} = options;

  let javaFrom = '';
  let javaTo = '';
  let javaRemove = '';

  if (javaDirectory != null) {
    if (isInside(appDirectory, javaDirectory)) {
      if (keepJavaRuntime) {
        javaFrom = path.join(previousDirectory, path.relative(appDirectory, javaDirectory));
        javaTo = javaDirectory;
      }
    } else if (!keepJavaRuntime) {
      javaRemove = javaDirectory;
    }
  }

  /** @type {string[]} */
  let launch = [];

  if (platform === 'win32') {
    launch = [relaunch ? executablePath : ''];
  } else if (relaunch) {
    launch = platform === 'darwin' ? ['/usr/bin/open', appDirectory] : [executablePath];
  }

  return [String(pid), appDirectory, newAppDirectory, previousDirectory, stagingDirectory, javaFrom, javaTo, javaRemove, logPath,
    workingDirectory, ...launch];
}

/** @type {string[]} */
const POWERSHELL_OPTIONS = ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'RemoteSigned'];

/**
 * Quotes an argument so that a Windows command line splits it back into exactly this argument.
 *
 * @param {string} argument
 * @returns {string}
 */
function quoteWindowsArgument(argument) {
  return `"${argument.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"`;
}

/**
 * @param {string} value
 * @returns {string} `value` as a single-quoted PowerShell string
 */
function quotePowerShellString(value) {
  return `'${value.replaceAll("'", "''")}'`;
}

/**
 * @param {string} powerShell
 * @param {string[]} args
 * @param {string} workingDirectory
 * @returns {string} the PowerShell command that starts `powerShell` with `args` in a hidden window and returns at once. A failure ends
 *   it with 1 and its message as UTF-8 on stderr.
 */
function startProcessCommand(powerShell, args, workingDirectory) {
  const argumentList = args.map(argument => quotePowerShellString(quoteWindowsArgument(argument))).join(', ');
  return `$ProgressPreference = 'SilentlyContinue'; try { Start-Process -FilePath ${quotePowerShellString(powerShell)}`
    + ` -WorkingDirectory ${quotePowerShellString(workingDirectory)} -WindowStyle Hidden -ArgumentList @(${argumentList})`
    + ' -ErrorAction Stop } catch { $message = [Text.Encoding]::UTF8.GetBytes($_.Exception.Message);'
    + ' [Console]::OpenStandardError().Write($message, 0, $message.Length); exit 1 }';
}

/** @type {number} */
const MAX_STDERR_LENGTH = 2_000;

/**
 * @param {InstallerChildProcess} child
 * @param {string} name
 * @returns {Promise<void>} resolves once `child` exits with 0, rejects otherwise, with its stderr in the message
 */
function exitOf(child, name) {
  let stderr = '';
  child.stderr?.on('data', chunk => {
    stderr = (stderr + chunk.toString('utf8')).slice(0, MAX_STDERR_LENGTH);
  });

  return new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('exit', code => {
      if (code === 0) {
        resolve();
      } else {
        const output = stderr.trim();
        reject(new Error(`${name} ended with ${code ?? 'an unknown signal'}${output === '' ? '' : `: ${output}`}`));
      }
    });
  });
}

/**
 * Copies the platform's script into the staging directory and starts it so that it outlives this process.
 *
 * @param {InstallRequest} request
 * @param {InstallerOptions} options
 * @returns {Promise<void>} resolves once the script runs on its own, rejects if it could not be started
 */
async function startInstaller(request, options) {
  const {platform, scriptDirectory, systemRoot, fileSystem, spawn} = options;

  const scriptName = platform === 'win32' ? 'install-update.ps1' : 'install-update.sh';
  const scriptPath = path.join(request.stagingDirectory, scriptName);
  fileSystem.writeFileSync(scriptPath, fileSystem.readFileSync(path.join(scriptDirectory, scriptName)));

  const workingDirectory = path.dirname(request.appDirectory);
  const scriptArguments = installArguments(request, options);

  if (platform !== 'win32') {
    const child = spawn('/bin/sh', [scriptPath, ...scriptArguments], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
      cwd: workingDirectory
    });
    child.unref();
    return;
  }

  // Windows PowerShell does not run without a console, and a detached child does not have that: it exits with 0 and does not run. A child
  // that is not detached is killed together with this process. So a short-lived PowerShell starts the script through Start-Process, which
  // gives it a console of its own outside this process's job.
  const powerShell = path.join(systemRoot, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  const command = startProcessCommand(powerShell, [...POWERSHELL_OPTIONS, '-File', scriptPath, ...scriptArguments], workingDirectory);
  const relay = spawn(powerShell, [...POWERSHELL_OPTIONS, '-EncodedCommand', Buffer.from(command, 'utf16le').toString('base64')], {
    detached: false,
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true,
    cwd: workingDirectory
  });
  await exitOf(relay, 'powershell.exe');
}

module.exports = {startInstaller, installArguments};
