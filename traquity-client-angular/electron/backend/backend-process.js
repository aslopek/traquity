const {jvmEnvironment} = require('../java/jvm-environment.js');
const {receiveHandover} = require('./backend-handover.js');
const {createStdoutChannel} = require('./stdout-channel.js');

/** @import {AuthRegistry} from '../config/auth-registry.js' */
/** @import {AuthState} from '../config/auth.js' */
/** @import {TraQuityConfig} from '../config/config-schema.js' */
/** @import {BackendReachability} from './backend-reachable.js' */
/** @import {BackendTrust} from './backend-trust.js' */
/** @import {LogoAuthorization} from './logo-authorization.js' */

/**
 * Owns the backend child process: spawning it, reading its output, guarding against a second concurrent spawn, and
 * recording a proven start. The config is read live at spawn time rather than captured at construction: the loaded
 * config object is mutated during a run, and a captured value would silently spawn against an old database.
 *
 * The trust in a backend lasts exactly as long as its process: it begins with the certificate the process hands over and is revoked when
 * the process ends. A stopped backend can be followed by another start any number of times, and each one is trusted on its own certificate.
 * The backend's token is added to requests for logos as long as the trust lasts.
 *
 * Never logs secrets.
 */

/**
 * Why a backend did not start: it handed over an unusable certificate or token and was therefore terminated, or it never became reachable
 * for any other reason.
 *
 * @typedef {'invalid-handover' | 'unreachable'} BackendStartFailure
 */

/**
 * A backend that became reachable. `token` is needed to access the API. `certificateFingerprint` is the SHA-256 fingerprint of the
 * certificate the backend serves the API with: 32 bytes as uppercase hex digits, separated by colons.
 *
 * @typedef {{reachable: true, token: string, certificateFingerprint: string}} ReachableBackend
 */

/**
 * Whether a launched backend became reachable.
 *
 * @typedef {ReachableBackend | {reachable: false, failure: BackendStartFailure}} BackendLaunch
 */

/**
 * What a start attempt says about the database it was made against. `startedFrom` is the state read *before* the
 * password was applied, which is what a failed start has to be routed on (epic ADR-003).
 *
 * @typedef {BackendLaunch & {startedFrom: AuthState}} BackendStartOutcome
 */

/**
 * The subset of `fs` required to log the backend's output - declared minimally, according to the
 * architecture guidelines.
 *
 * @typedef {Object} BackendLogFileSystem
 * @property {(path: string, options: {flags: string, mode: number}) => import('node:fs').WriteStream} createWriteStream
 */

/**
 * The mode the log file is created with: readable and writable by its owner only. Whatever a backend prints - queries,
 * stack traces, the data they carry - is readable to every local account under a default umask otherwise. It applies
 * to a file being created, so a log already on disk keeps the mode it has.
 *
 * @type {number}
 */
const LOG_FILE_MODE = 0o600;

/**
 * How long a backend gets to shut down after its stdin was closed, before it is killed.
 *
 * @type {number}
 */
const SHUTDOWN_TIMEOUT_MILLISECONDS = 10_000;

/** @type {BackendLaunch} */
const UNREACHABLE = {
  reachable: false,
  failure: 'unreachable'
};

/**
 * The subset of the child's stdin this module writes through: the password's line, kept open for the rest of the run
 * and closed only to ask the backend to shut down.
 *
 * @typedef {Object} BackendStdin
 * @property {(chunk: Buffer, callback: () => void) => boolean} write false signals backpressure, never a failed write
 * @property {() => void} end
 * @property {(event: 'error', listener: (error: Error) => void) => void} on
 */

/**
 * The subset of `ChildProcessWithoutNullStreams` this module actually touches - declared minimally,
 * according to the architecture guidelines.
 *
 * @typedef {Object} SpawnedBackendProcess
 * @property {(event: 'exit' | 'error' | 'close', listener: () => void) => void} on
 * @property {Pick<import('node:stream').Readable, 'pipe'>} stdout
 * @property {Pick<import('node:stream').Readable, 'pipe' | 'resume'>} stderr
 * @property {(signal: NodeJS.Signals) => void} kill
 * @property {BackendStdin} stdin
 */

/**
 * @typedef {Object} BackendProcessOptions
 * @property {(command: string, args: string[], options: {env: NodeJS.ProcessEnv}) => SpawnedBackendProcess} spawn
 * @property {() => Promise<string | null>} resolveJava injected, so how a JVM is found stays outside this module;
 *   null means no runtime resolved, which spawns nothing
 * @property {string} backendPath
 * @property {TraQuityConfig} config read live at spawn time
 * @property {Pick<AuthRegistry, 'recordProvenStart' | 'stateOf'>} authRegistry
 * @property {BackendReachability} backendReachability
 * @property {Pick<BackendTrust, 'trust' | 'revoke'>} backendTrust
 * @property {Pick<LogoAuthorization, 'useToken' | 'forgetToken'>} logoAuthorization
 * @property {BackendLogFileSystem} logFileSystem
 * @property {string} logPath
 * @property {(milliseconds: number) => Promise<void>} delay
 * @property {(message: string) => void} log
 * @property {Pick<Console, 'error'>} [logger]
 */

/**
 * @typedef {Object} BackendProcess
 * @property {(password: string) => Promise<BackendStartOutcome>} start waits for a backend that is still being stopped, and rejects if one
 *   is running or starting
 * @property {() => Promise<void>} stop asks the running backend to shut down, and resolves once it exited or was killed for taking longer
 *   than `SHUTDOWN_TIMEOUT_MILLISECONDS`. Resolves immediately if none is running.
 */

/**
 * @param {BackendProcessOptions} options
 * @returns {BackendProcess}
 */
function createBackendProcess(options) {
  const {
    spawn, resolveJava, backendPath, config, authRegistry, backendReachability, backendTrust, logoAuthorization, logFileSystem, logPath,
    delay, log
  } = options;
  const logger = options.logger ?? console;

  /** @type {SpawnedBackendProcess | null} */
  let child = null;

  // set synchronously by `start`, before its first `await`. Java resolution is itself a spawned process, so a guard
  // reading `child` alone would let two overlapping calls through and spawn twice - and the first child would then be
  // orphaned, with nothing holding a reference `stop()` could reach.
  let starting = false;

  /** @type {Promise<void> | null} the stop in progress */
  let stopping = null;

  /**
   * Whether a backend is running or on its way up - both refuse a further start. One that is being stopped is neither.
   *
   * @returns {boolean}
   */
  function isRunning() {
    return starting || (child != null && stopping == null);
  }

  /**
   * Forgets a backend that ended, the trust in it and its token. Does nothing for one that was already forgotten: by then trust and token
   * belong to the backend started after it.
   *
   * @param {SpawnedBackendProcess} spawnedProcess
   * @returns {void}
   */
  function forget(spawnedProcess) {
    if (child === spawnedProcess) {
      child = null;
      backendTrust.revoke();
      logoAuthorization.forgetToken();
    }
  }

  /**
   * The child's environment: what the app runs with, the configured entries, and the marker that tells the backend to take
   * the database password from its stdin instead. What `jvm-environment.js` strips is stripped *after* the config file's
   * own entries are merged in, so neither an inherited nor a hand-written `TQ_DB_FILE_PASSWORD` can put a plaintext
   * password back into the very environment block this channel exists to keep it out of.
   *
   * @returns {NodeJS.ProcessEnv}
   */
  function backendEnvironment() {
    return jvmEnvironment({
      ...process.env,
      ...config.env,
      TQ_DB_FILE_PASSWORD_STDIN: 'true'
    });
  }

  /**
   * Writes the password as the first line of the child's stdin: its UTF-8 bytes followed by one line feed. A
   * passwordless database writes the bare line feed, which is the explicit passwordless handover. The stream is left
   * open - closing it is a shutdown request, not part of the handover.
   *
   * Returns synchronously, and the start deliberately does not await the write: a child that never drains would
   * otherwise stall `start` before the reachability poll - the one place a failed start is decided - ever gets to run.
   *
   * @param {BackendStdin} stdin
   * @param {string} password
   * @returns {void}
   */
  function handOverPassword(stdin, password) {
    // a JVM that died before reading (unusable java, corrupt jar) makes the write fail with EPIPE; an unhandled `error`
    // event on the stream would take the main process down with it. The message never carries the payload.
    stdin.on('error', (error) => logger.error('Failed to hand the database password to the backend:', error.message));

    /** @type {Buffer<ArrayBuffer>} */
    const lineBytes = Buffer.from(`${password}\n`, 'utf8');
    // Node queues the chunk by reference, so the buffer is zeroed only after the write calls back
    stdin.write(lineBytes, () => lineBytes.fill(0));
  }

  /**
   * Spawns a backend and remembers it until it ends.
   *
   * @param {string} java
   * @returns {SpawnedBackendProcess}
   */
  function spawnBackend(java) {
    /** @type {SpawnedBackendProcess} */
    const spawnedProcess = spawn(java, ['-jar', backendPath], {env: backendEnvironment()});
    child = spawnedProcess;
    spawnedProcess.on('exit', () => forget(spawnedProcess));
    spawnedProcess.on('error', () => forget(spawnedProcess));
    return spawnedProcess;
  }

  /**
   * Spawns a backend and waits until it is reachable or has failed. A backend that hands over something unusable is terminated.
   *
   * @param {string} password
   * @returns {Promise<BackendLaunch>}
   */
  async function launch(password) {
    /** @type {string | null} */
    const java = await resolveJava();
    if (java == null) {
      log('[backend] No Java runtime resolved; backend not started.');
      return UNREACHABLE;
    }

    const spawnedProcess = spawnBackend(java);
    handOverPassword(spawnedProcess.stdin, password);

    const handover = await receiveHandover({
      child: spawnedProcess,
      readBlocks: consumers => readOutput(spawnedProcess, consumers),
      delay,
      log
    });

    // a killed backend is forgotten before it exits. Trust that begins after that would never be revoked.
    if (handover.status === 'ended' || child !== spawnedProcess) {
      return UNREACHABLE;
    }

    if (handover.status === 'invalid') {
      log(`[backend] The backend handed over a malformed ${handover.part}. Terminating.`);
      await stop();
      return {
        reachable: false,
        failure: 'invalid-handover'
      };
    }

    const {certificate, token} = handover;
    backendTrust.trust(certificate);
    logoAuthorization.useToken(token);
    const reachable = await backendReachability.waitUntilReachable(spawnedProcess, certificate.toString(), token);
    return reachable ? {
      reachable,
      token,
      certificateFingerprint: certificate.fingerprint256
    } : UNREACHABLE;
  }

  /**
   * @param {string} password
   * @returns {Promise<BackendStartOutcome>}
   */
  async function start(password) {
    if (isRunning()) {
      throw new Error('A backend is already running');
    }
    starting = true;

    try {
      // until it is gone, a backend being stopped holds the port and the database file the next one needs
      await stopping;
      /** @type {string | null} */
      const databasePath = config.env.TQ_DB_FILE_PATH ?? null;
      /** @type {AuthState} */
      const startedFrom = databasePath == null ? 'pending' : authRegistry.stateOf(databasePath);

      const launched = await launch(password);
      // a reachable backend proves the H2 file was decrypted with this password - and only then is it recorded
      if (launched.reachable && databasePath != null) {
        authRegistry.recordProvenStart(databasePath, password);
      }
      return {
        ...launched,
        startedFrom
      };
    } finally {
      // a start that got as far as a running child leaves `child` to answer `isRunning`; a failed one has already
      // cleared it from the child's own `exit`/`error`, so a later start never finds a stale one
      starting = false;
    }
  }

  /**
   * Writes the output of a backend to the log file, except for the blocks in it. A log file that cannot be written does not stop the
   * reading: the backend would block on a full pipe, and its blocks might never arrive.
   *
   * @param {SpawnedBackendProcess} spawnedProcess
   * @param {ReadonlyMap<string, (content: string) => void>} consumers per media type, what consumes the content of its first block
   * @returns {void}
   */
  function readOutput(spawnedProcess, consumers) {
    const channel = createStdoutChannel(consumers);
    spawnedProcess.stdout.pipe(channel, {end: false});
    // both output streams have ended by then, so ending the channel, and the log stream with it, loses nothing
    spawnedProcess.on('close', () => channel.end());

    /**
     * @param {unknown} error
     * @returns {void}
     */
    function discardLog(error) {
      logger.error(`Failed to write backend log to ${logPath}:`, error);
      channel.resume();
      spawnedProcess.stderr.resume();
    }

    try {
      /** @type {import('node:fs').WriteStream} */
      const logStream = logFileSystem.createWriteStream(logPath, {flags: 'a', mode: LOG_FILE_MODE});
      logStream.on('error', discardLog);
      channel.pipe(logStream);
      spawnedProcess.stderr.pipe(logStream, {end: false});
    } catch (error) {
      discardLog(error);
    }
  }

  /**
   * @returns {Promise<void>}
   */
  function stop() {
    if (child == null) {
      return Promise.resolve();
    }
    stopping ??= shutDown(child).finally(() => {
      stopping = null;
    });
    return stopping;
  }

  /**
   * @param {SpawnedBackendProcess} runningChild
   * @returns {Promise<void>}
   */
  async function shutDown(runningChild) {
    /** @type {Promise<'exited'>} */
    const exited = new Promise(resolve => runningChild.on('exit', () => resolve('exited')));
    runningChild.stdin.end();

    /** @type {'exited' | 'timeout'} */
    const outcome = await Promise.race([exited, delay(SHUTDOWN_TIMEOUT_MILLISECONDS).then(() => /** @type {'timeout'} */ ('timeout'))]);
    if (outcome === 'timeout') {
      runningChild.kill('SIGKILL');
    }
    forget(runningChild);
  }

  return {start, stop};
}

module.exports = {createBackendProcess};
