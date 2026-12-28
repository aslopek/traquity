const {PassThrough, Writable} = require('node:stream');
const {afterEach, beforeEach, describe, expect, it, jest} = require('@jest/globals');
const {CERTIFICATE, OTHER_CERTIFICATE} = require('../testing/backend-certificates.js');
const {createBackendProcess} = require('./backend-process.js');

/** @import {AuthRegistry} from '../config/auth-registry.js' */
/** @import {AuthState} from '../config/auth.js' */
/** @import {TraQuityConfig} from '../config/config-schema.js' */
/** @import {BackendLogFileSystem, BackendProcess, BackendStartOutcome, BackendStdin, SpawnedBackendProcess} from './backend-process.js' */
/** @import {BackendReachability} from './backend-reachable.js' */
/** @import {BackendTrust} from './backend-trust.js' */
/** @import {LogoAuthorization} from './logo-authorization.js' */

describe('backendProcess', () => {
  const backendPath = 'C:\\app\\resources\\backend.jar';
  const logPath = 'C:\\app\\traquity.log';
  const databasePath = 'C:\\Users\\x\\traquity';
  const password = 'hunter2';
  const java = 'java';

  const certificateBlock = `===== OPENING TRAQUITY HANDOVER application/pem-certificate-chain =====
${CERTIFICATE}===== CLOSING TRAQUITY HANDOVER =====
`;

  // the SHA-256 fingerprint of CERTIFICATE
  const certificateFingerprint = '0D:F1:F7:E7:55:DC:F3:AB:A3:CB:44:2F:B5:96:DC:B6:5F:0E:41:DA:9B:A9:CE:28:9B:E8:8C:0E:34:63:EC:D1';

  const token = 'mK3vQ9xT_7bLr2WcYd-8sNfHjE5uPzA1oGiVtRkX0Bw';
  const tokenBlock = `===== OPENING TRAQUITY HANDOVER application/vnd.traquity.token =====
${token}
===== CLOSING TRAQUITY HANDOVER =====
`;

  /** @type {TraQuityConfig} */
  let config;

  /** @type {SpawnedBackendProcess} */
  let child;

  /** @type {PassThrough} */
  let stdout;

  /** @type {PassThrough} */
  let stderr;

  /** @type {string} what the backend writes to its standard output on every start */
  let startOutput;

  /** @type {string} what was written to the log file */
  let logged;

  /** @type {import('node:fs').WriteStream} */
  let logStream;

  const spawn = jest.fn(/** @type {(command: string, args: string[], options: {env: NodeJS.ProcessEnv}) => SpawnedBackendProcess} */
    (() => child));
  const resolveJava = jest.fn(/** @type {() => Promise<string | null>} */ (() => Promise.resolve(java)));
  const stateOf = jest.fn(/** @type {(databasePath: string) => AuthState} */ (() => 'pending'));
  const recordProvenStart = jest.fn(/** @type {AuthRegistry['recordProvenStart']} */ (() => undefined));
  const waitUntilReachable = jest.fn(/** @type {BackendReachability['waitUntilReachable']} */ (() => Promise.resolve(true)));
  const trust = jest.fn(/** @type {BackendTrust['trust']} */ (() => undefined));
  const revoke = jest.fn(/** @type {BackendTrust['revoke']} */ (() => undefined));
  const useToken = jest.fn(/** @type {LogoAuthorization['useToken']} */ (() => undefined));
  const forgetToken = jest.fn(/** @type {LogoAuthorization['forgetToken']} */ (() => undefined));
  const createWriteStream = jest.fn(/** @type {(path: string, options: {flags: string, mode: number}) => import('node:fs').WriteStream} */
    (() => logStream));
  const error = jest.fn(/** @type {(message: string, cause: unknown) => void} */ (() => undefined));
  // a stub for something asynchronous models waiting: a delay that resolves immediately would starve `stop`'s race
  const delay = jest.fn(/** @type {(milliseconds: number) => Promise<void>} */ (() => new Promise(() => undefined)));
  const childOn = jest.fn(/** @type {SpawnedBackendProcess['on']} */ (() => undefined));
  const childKill = jest.fn(/** @type {SpawnedBackendProcess['kill']} */ (() => undefined));
  const childStdinWrite = jest.fn(/** @type {BackendStdin['write']} */ (() => true));
  const childStdinEnd = jest.fn(/** @type {BackendStdin['end']} */ (() => undefined));
  const childStdinOn = jest.fn(/** @type {BackendStdin['on']} */ (() => undefined));

  /** @type {BackendProcess} */
  let backendProcess;

  beforeEach(() => {
    jest.clearAllMocks();
    resolveJava.mockResolvedValue(java);
    stateOf.mockReturnValue('pending');
    waitUntilReachable.mockResolvedValue(true);
    startOutput = certificateBlock + tokenBlock;
    logged = '';

    // a stand-in for `WriteStream`, which would open a file
    logStream = /** @type {import('node:fs').WriteStream} */ (new Writable({
      write: (chunk, _encoding, callback) => {
        logged += chunk;
        callback();
      }
    }));

    createWriteStream.mockImplementation(() => logStream);
    childStdinWrite.mockReturnValue(true);
    delay.mockImplementation(() => new Promise(() => undefined));

    config = {
      env: {TQ_DB_FILE_PATH: databasePath},
      auth: {}
    };

    stderr = new PassThrough();
    child = {
      on: childOn,
      stdout: new PassThrough(),
      stderr,
      kill: childKill,
      stdin: {
        write: childStdinWrite,
        end: childStdinEnd,
        on: childStdinOn
      }
    };
    // every backend is its own process with its own output
    spawn.mockImplementation(() => {
      stdout = new PassThrough();
      stdout.write(startOutput);
      child = {
        ...child,
        stdout
      };
      return child;
    });

    /** @type {Pick<AuthRegistry, 'recordProvenStart' | 'stateOf'>} */
    const authRegistry = {recordProvenStart, stateOf};

    /** @type {BackendReachability} */
    const backendReachability = {waitUntilReachable};

    /** @type {Pick<BackendTrust, 'trust' | 'revoke'>} */
    const backendTrust = {trust, revoke};

    /** @type {Pick<LogoAuthorization, 'useToken' | 'forgetToken'>} */
    const logoAuthorization = {useToken, forgetToken};

    /** @type {BackendLogFileSystem} */
    const logFileSystem = {createWriteStream};

    backendProcess = createBackendProcess({
      spawn,
      resolveJava,
      backendPath,
      config,
      authRegistry,
      backendReachability,
      backendTrust,
      logoAuthorization,
      logFileSystem,
      logPath,
      delay,
      log: () => undefined,
      logger: {error}
    });
  });

  afterEach(() => {
    // the tests arranging an inherited environment must not leak it into the rest of the run
    delete process.env['TQ_DB_FILE_PASSWORD'];
    delete process.env['JAVA_TOOL_OPTIONS'];
    delete process.env['JDK_JAVA_OPTIONS'];
    delete process.env['_JAVA_OPTIONS'];
  });

  /**
   * Fires every listener registered on the child for an event so far - `start` registers an `exit` listener to forget the child, and
   * `stop` registers its own to learn the child exited.
   *
   * @param {'exit' | 'error' | 'close'} firedEvent
   * @returns {void}
   */
  function fire(firedEvent) {
    for (const [event, listener] of childOn.mock.calls) {
      if (event === firedEvent) {
        listener();
      }
    }
  }

  /**
   * @returns {void}
   */
  function fireExit() {
    fire('exit');
  }

  /**
   * Resolves after everything the streams have queued so far was read.
   *
   * @returns {Promise<void>}
   */
  function flushStreams() {
    return new Promise(resolve => {
      setImmediate(resolve);
    });
  }

  it('spawns the resolved java binary with the jar and the stdin marker', async () => {
    await backendProcess.start(password);

    expect(spawn).toHaveBeenCalledTimes(1);
    expect(spawn).toHaveBeenCalledWith(java, ['-jar', backendPath], {
      env: expect.objectContaining({
        TQ_DB_FILE_PATH: databasePath,
        TQ_DB_FILE_PASSWORD_STDIN: 'true'
      })
    });
    const env = /** @type {NodeJS.ProcessEnv} */ (spawn.mock.calls[0]?.[2]?.env ?? {});
    expect(Object.keys(env)).not.toContain('TQ_DB_FILE_PASSWORD');
  });

  it('carries no database password anywhere in the spawned environment', async () => {
    await backendProcess.start(password);

    const env = /** @type {NodeJS.ProcessEnv} */ (spawn.mock.calls[0]?.[2]?.env ?? {});
    const stringifiedEnv = JSON.stringify(env);
    expect(stringifiedEnv).not.toContain(password);
    expect(stringifiedEnv).not.toContain('TQ_DB_FILE_PASSWORD"');
    expect(stringifiedEnv).not.toContain('TQ_DB_FILE_PASSWORD\\');
  });

  it('drops a database password the config file carries in its env block', async () => {
    config.env['TQ_DB_FILE_PASSWORD'] = 'from-the-config-file';

    await backendProcess.start(password);

    const env = /** @type {NodeJS.ProcessEnv} */ (spawn.mock.calls[0]?.[2]?.env ?? {});
    const stringifiedEnv = JSON.stringify(env);
    expect(stringifiedEnv).not.toContain('from-the-config-file');
  });

  it('drops a database password inherited from the app\'s own environment', async () => {
    process.env['TQ_DB_FILE_PASSWORD'] = 'from-the-shell';

    await backendProcess.start(password);

    const env = /** @type {NodeJS.ProcessEnv} */ (spawn.mock.calls[0]?.[2]?.env ?? {});
    const stringifiedEnv = JSON.stringify(env);
    expect(stringifiedEnv).not.toContain('from-the-shell');
  });

  it('drops the variables the spawned JVM would take extra command-line arguments from', async () => {
    process.env['JAVA_TOOL_OPTIONS'] = '-javaagent:/tmp/tool.jar';
    process.env['JDK_JAVA_OPTIONS'] = '-javaagent:/tmp/jdk.jar';
    process.env['_JAVA_OPTIONS'] = '-javaagent:/tmp/underscore.jar';

    await backendProcess.start(password);

    const env = /** @type {NodeJS.ProcessEnv} */ (spawn.mock.calls[0]?.[2]?.env ?? {});
    expect(Object.keys(env)).not.toContain('JAVA_TOOL_OPTIONS');
    expect(Object.keys(env)).not.toContain('JDK_JAVA_OPTIONS');
    expect(Object.keys(env)).not.toContain('_JAVA_OPTIONS');
    expect(JSON.stringify(env)).not.toContain('javaagent');
  });

  it('drops JVM option variables the config file carries in its env block', async () => {
    config.env['_JAVA_OPTIONS'] = '-javaagent:/tmp/from-the-config-file.jar';

    await backendProcess.start(password);

    const env = /** @type {NodeJS.ProcessEnv} */ (spawn.mock.calls[0]?.[2]?.env ?? {});
    expect(Object.keys(env)).not.toContain('_JAVA_OPTIONS');
    expect(JSON.stringify(env)).not.toContain('from-the-config-file');
  });

  it('resolves with a reachable outcome and the state it was started from', async () => {
    stateOf.mockReturnValue('scrypt');

    const outcome = await backendProcess.start(password);

    expect(outcome).toEqual(/** @satisfies {BackendStartOutcome} */ ({
      reachable: true,
      startedFrom: 'scrypt',
      token,
      certificateFingerprint
    }));
  });

  it('ignores a second token of the backend', async () => {
    startOutput = tokenBlock + tokenBlock.replace(token, 'A'.repeat(43)) + certificateBlock;

    const outcome = await backendProcess.start(password);

    expect(outcome).toEqual(/** @satisfies {BackendStartOutcome} */ ({
      reachable: true,
      startedFrom: 'pending',
      token,
      certificateFingerprint
    }));
  });

  it('checks the reachability with the certificate and the token of the backend', async () => {
    await backendProcess.start(password);

    expect(waitUntilReachable).toHaveBeenCalledTimes(1);
    expect(waitUntilReachable).toHaveBeenCalledWith(child, CERTIFICATE, token);
  });

  it.each([
    ['no certificate', tokenBlock],
    ['no token', certificateBlock]
  ])('resolves with an unreachable outcome for a backend that ends and handed over %s', async (_description, output) => {
    startOutput = output;

    const started = backendProcess.start(password);
    await flushStreams();
    fireExit();

    await expect(started).resolves.toEqual({
      reachable: false,
      startedFrom: 'pending',
      failure: 'unreachable'
    });
    expect(trust).not.toHaveBeenCalled();
    expect(waitUntilReachable).not.toHaveBeenCalled();
    expect(recordProvenStart).not.toHaveBeenCalled();
  });

  it('resolves with an unreachable outcome', async () => {
    waitUntilReachable.mockResolvedValue(false);

    const outcome = await backendProcess.start(password);

    expect(outcome).toEqual({reachable: false, startedFrom: 'pending', failure: 'unreachable'});
  });

  it('records a proven start when reachable', async () => {
    await backendProcess.start(password);

    expect(recordProvenStart).toHaveBeenCalledTimes(1);
    expect(recordProvenStart).toHaveBeenCalledWith(databasePath, password);
  });

  it('does not record a proven start when unreachable', async () => {
    waitUntilReachable.mockResolvedValue(false);

    await backendProcess.start(password);

    expect(recordProvenStart).not.toHaveBeenCalled();
  });

  it('does not record a proven start when no database is configured', async () => {
    config.env = {};

    await backendProcess.start(password);

    expect(recordProvenStart).not.toHaveBeenCalled();
  });

  it('writes the password and one line feed as UTF-8 bytes to stdin', async () => {
    await backendProcess.start(password);

    expect(childStdinWrite.mock.calls).toEqual([[Buffer.from(`${password}\n`, 'utf8'), expect.any(Function)]]);
  });

  it('writes a non-ASCII password as UTF-8', async () => {
    const nonAsciiPassword = 'äöüßé';

    await backendProcess.start(nonAsciiPassword);

    expect(childStdinWrite.mock.calls[0]?.[0]).toEqual(Buffer.from(`${nonAsciiPassword}\n`, 'utf8'));
  });

  it('writes a bare line feed for a passwordless database', async () => {
    await backendProcess.start('');

    expect(childStdinWrite.mock.calls).toEqual([[Buffer.from('\n', 'utf8'), expect.any(Function)]]);
  });

  it('leaves the child\'s stdin open', async () => {
    await backendProcess.start(password);

    expect(childStdinEnd).not.toHaveBeenCalled();
  });

  it('leaves the child\'s stdin open for a passwordless database', async () => {
    await backendProcess.start('');

    expect(childStdinEnd).not.toHaveBeenCalled();
  });

  it('zeroes the password buffer once the write drained', async () => {
    await backendProcess.start(password);

    const writtenBuffer = /** @type {Buffer} */ (childStdinWrite.mock.calls[0]?.[0]);
    const writeCallback = /** @type {() => void} */ (childStdinWrite.mock.calls[0]?.[1]);
    writeCallback();

    expect(writtenBuffer).toHaveLength(Buffer.byteLength(`${password}\n`, 'utf8'));
    for (const byte of writtenBuffer) {
      expect(byte).toBe(0);
    }
  });

  it('survives a failed write to a child that died before reading', async () => {
    await backendProcess.start(password);

    const errorListener = /** @type {(error: Error) => void} */ (
      childStdinOn.mock.calls.find(([event]) => event === 'error')?.[1]
    );

    expect(() => errorListener(new Error('write EPIPE'))).not.toThrow();
  });

  it('never logs the password when the write fails', async () => {
    await backendProcess.start(password);

    const errorListener = /** @type {(error: Error) => void} */ (
      childStdinOn.mock.calls.find(([event]) => event === 'error')?.[1]
    );
    errorListener(new Error('write EPIPE'));

    for (const call of error.mock.calls) {
      for (const argument of call) {
        expect(String(argument)).not.toContain(password);
      }
    }
  });

  it('leaves the password buffer intact until the write callback runs', async () => {
    await backendProcess.start(password);

    const writtenBuffer = /** @type {Buffer} */ (childStdinWrite.mock.calls[0]?.[0]);
    expect(writtenBuffer).toEqual(Buffer.from(`${password}\n`, 'utf8'));
  });

  describe('the output of the backend', () => {
    beforeEach(async () => {
      await backendProcess.start(password);
    });

    it('is logged except for its blocks', async () => {
      stdout.write(`a1\na2\n${certificateBlock}b1\n`);
      await flushStreams();

      expect(logged).toBe('a1\na2\nb1\n');
      expect(createWriteStream).toHaveBeenCalledTimes(1);
      expect(createWriteStream).toHaveBeenCalledWith(logPath, {flags: 'a', mode: 0o600});
    });

    it('is logged as it is on standard error, blocks included', async () => {
      stderr.write(`e1\n${certificateBlock}`);
      await flushStreams();

      expect(logged).toBe(`e1\n${certificateBlock}`);
    });

    it('is logged up to its last line once the backend has ended', async () => {
      stdout.end('a1\nthe last line');
      stderr.end();
      await flushStreams();
      fire('close');
      await flushStreams();

      expect(logged).toBe('a1\nthe last line');
      expect(logStream.writableFinished).toBe(true);
    });
  });

  describe('trust', () => {
    it('begins with the certificate the backend hands over', async () => {
      await backendProcess.start(password);

      // compared as text, because two certificates are always equal to jest
      expect(trust.mock.calls.map(([certificate]) => certificate.toString())).toEqual([CERTIFICATE]);
      expect(revoke).not.toHaveBeenCalled();
    });

    it('ignores every certificate after the first one', async () => {
      startOutput = certificateBlock + certificateBlock.replace(CERTIFICATE, OTHER_CERTIFICATE) + tokenBlock;

      await backendProcess.start(password);

      expect(trust.mock.calls.map(([certificate]) => certificate.toString())).toEqual([CERTIFICATE]);
    });

    it('does not begin with a certificate on standard error', async () => {
      startOutput = tokenBlock;
      void backendProcess.start(password);
      await flushStreams();

      stderr.write(certificateBlock);
      await flushStreams();

      expect(trust).not.toHaveBeenCalled();
    });

    it.each([
      'exit',
      'error'
    ])('ends with the process on %s', async event => {
      await backendProcess.start(password);

      fire(/** @type {'exit' | 'error'} */ (event));

      expect(revoke).toHaveBeenCalledTimes(1);
      expect(revoke).toHaveBeenCalledWith();
    });

    it('ends with a backend that is stopped, once it exited', async () => {
      await backendProcess.start(password);

      const stopped = backendProcess.stop();
      expect(revoke).not.toHaveBeenCalled();
      fireExit();
      await stopped;

      expect(revoke).toHaveBeenCalledTimes(1);
      expect(revoke).toHaveBeenCalledWith();
    });

    it('does not begin with a certificate read after the process ended', async () => {
      startOutput = '';
      const started = backendProcess.start(password);
      await flushStreams();
      fireExit();
      await started;

      stdout.write(certificateBlock + tokenBlock);
      await flushStreams();

      expect(trust).not.toHaveBeenCalled();
    });

    it('does not begin with a certificate read after the process was killed', async () => {
      startOutput = '';
      const started = backendProcess.start(password);
      await flushStreams();
      delay.mockResolvedValue(undefined);
      await backendProcess.stop();

      stdout.write(certificateBlock + tokenBlock);

      await expect(started).resolves.toEqual({
        reachable: false,
        startedFrom: 'pending',
        failure: 'unreachable'
      });
      expect(trust).not.toHaveBeenCalled();
    });

    it('is not revoked by the late exit of a backend that was killed before this one started', async () => {
      await backendProcess.start(password);
      delay.mockResolvedValue(undefined);
      await backendProcess.stop();
      const listenersOfKilled = childOn.mock.calls.filter(([event]) => event === 'exit').map(([, listener]) => listener);
      await backendProcess.start(password);
      revoke.mockClear();

      // the killed backend exits only now, while the next one runs. Both share `childOn`, so `fireExit` would end the running one as well
      for (const listener of listenersOfKilled) {
        listener();
      }

      // `stop` already revoked the trust in the killed backend, before `mockClear`. A call counted here would revoke it in the running one
      expect(revoke).not.toHaveBeenCalled();
    });

    function logCannotBeOpened() {
      createWriteStream.mockImplementation(() => {
        throw new Error('EACCES');
      });
    }

    function logCannotBeWrittenTo() {
      logStream = /** @type {import('node:fs').WriteStream} */ (new Writable({
        write: (_chunk, _encoding, callback) => callback(new Error('ENOSPC'))
      }));
    }

    it.each([
      ['cannot be opened', logCannotBeOpened],
      ['cannot be written to', logCannotBeWrittenTo]
    ])('begins even if the log file %s', async (_description, arrange) => {
      arrange();
      startOutput = '';
      const started = backendProcess.start(password);
      await flushStreams();

      // more than the streams buffer, so that nothing gets through unless the output keeps being read
      stdout.write(`${'x'.repeat(1023)}\n`.repeat(1024));
      stderr.write(Buffer.alloc(1024 * 1024));
      stdout.write(certificateBlock + tokenBlock);
      await started;

      expect(trust.mock.calls.map(([certificate]) => certificate.toString())).toEqual([CERTIFICATE]);
      expect(stderr.readableLength).toBe(0);
    });
  });

  describe('the token for logos', () => {
    it('is the one the backend hands over', async () => {
      await backendProcess.start(password);

      expect(useToken).toHaveBeenCalledTimes(1);
      expect(useToken).toHaveBeenCalledWith(token);
      expect(forgetToken).not.toHaveBeenCalled();
    });

    it.each([
      'exit',
      'error'
    ])('is forgotten with the process on %s', async event => {
      await backendProcess.start(password);

      fire(/** @type {'exit' | 'error'} */ (event));

      expect(forgetToken).toHaveBeenCalledTimes(1);
      expect(forgetToken).toHaveBeenCalledWith();
    });
  });

  describe('when the backend hands over something unusable', () => {
    const invalidCertificateBlock = certificateBlock.replace(CERTIFICATE, 'not a certificate\n');
    const shortTokenBlock = tokenBlock.replace(token, token.slice(1));

    beforeEach(() => {
      startOutput = '';
    });

    it.each([
      ['certificate', invalidCertificateBlock],
      ['token', shortTokenBlock]
    ])('terminates the backend and reports the invalid handover for something that is no %s', async (_description, block) => {
      const started = backendProcess.start(password);
      await flushStreams();
      expect(childStdinEnd).not.toHaveBeenCalled();

      stdout.write(block);
      await flushStreams();
      expect(childStdinEnd).toHaveBeenCalledTimes(1);
      expect(childStdinEnd).toHaveBeenCalledWith();
      fireExit();

      await expect(started).resolves.toEqual({
        reachable: false,
        startedFrom: 'pending',
        failure: 'invalid-handover'
      });
      expect(trust).not.toHaveBeenCalled();
      expect(waitUntilReachable).not.toHaveBeenCalled();
      expect(recordProvenStart).not.toHaveBeenCalled();
    });

    it('does not terminate a newly started backend when a malformed token of the previous one arrives late', async () => {
      const ended = backendProcess.start(password);
      await flushStreams();
      const stdoutOfEnded = stdout;
      fireExit();
      await ended;
      void backendProcess.start(password);
      await flushStreams();

      stdoutOfEnded.write(shortTokenBlock);
      await flushStreams();

      expect(spawn).toHaveBeenCalledTimes(2);
      expect(childStdinEnd).not.toHaveBeenCalled();
    });

    it('kills a backend that does not terminate in time', async () => {
      delay.mockResolvedValue(undefined);
      void backendProcess.start(password);
      await flushStreams();

      stdout.write(invalidCertificateBlock);
      await flushStreams();

      expect(childKill).toHaveBeenCalledTimes(1);
      expect(childKill).toHaveBeenCalledWith('SIGKILL');
    });
  });

  describe('when Java does not resolve', () => {
    beforeEach(() => {
      resolveJava.mockResolvedValue(null);
    });

    it('spawns nothing and reports an unreachable outcome', async () => {
      const outcome = await backendProcess.start(password);

      expect(spawn).not.toHaveBeenCalled();
      expect(outcome).toEqual({
        reachable: false,
        startedFrom: 'pending',
        failure: 'unreachable'
      });
    });

    it('records no proven start', async () => {
      await backendProcess.start(password);

      expect(recordProvenStart).not.toHaveBeenCalled();
    });
  });

  describe('while a backend is running', () => {
    beforeEach(async () => {
      await backendProcess.start(password);
      jest.clearAllMocks();
    });

    it('rejects a second start', async () => {
      await expect(backendProcess.start(password)).rejects.toThrow('A backend is already running');
    });

    it('does not spawn a second child process', async () => {
      await backendProcess.start(password).catch(() => undefined);

      expect(spawn).not.toHaveBeenCalled();
    });
  });

  describe('while a start is still resolving java', () => {
    beforeEach(() => {
      // a java resolution that never settles keeps the first start in flight for the whole test, which is the
      // window in which nothing has been spawned yet and `child` is still null
      resolveJava.mockImplementation(() => new Promise(() => undefined));
      void backendProcess.start(password);
    });

    it('rejects a second start', async () => {
      await expect(backendProcess.start(password)).rejects.toThrow('A backend is already running');
    });

    it('does not spawn a child process for the second start', async () => {
      await backendProcess.start(password).catch(() => undefined);

      expect(spawn).not.toHaveBeenCalled();
    });
  });

  describe('after the child exited', () => {
    beforeEach(async () => {
      await backendProcess.start(password);
      const exitCall = childOn.mock.calls.find(([event]) => event === 'exit');
      const exitListener = /** @type {() => void} */ (exitCall?.[1]);
      exitListener();
    });

    it('allows a retry that spawns again with the given password', async () => {
      // clears the first start's spawn call, so the assertion below can only be satisfied by the retry's own
      jest.clearAllMocks();
      const retryPassword = 'hunter3';

      await backendProcess.start(retryPassword);

      expect(spawn).toHaveBeenCalledTimes(1);
      expect(spawn).toHaveBeenCalledWith(java, ['-jar', backendPath], {
        env: expect.objectContaining({TQ_DB_FILE_PASSWORD_STDIN: 'true'})
      });
      expect(childStdinWrite.mock.calls[0]?.[0]).toEqual(Buffer.from(`${retryPassword}\n`, 'utf8'));
    });
  });

  describe('stop', () => {
    it('closes the child\'s stdin and does not kill it', async () => {
      await backendProcess.start(password);

      const stopped = backendProcess.stop();
      fireExit();
      await stopped;

      expect(childStdinEnd).toHaveBeenCalledTimes(1);
      expect(childStdinEnd).toHaveBeenCalledWith();
      expect(childKill).not.toHaveBeenCalled();
    });

    it('does nothing when no backend has been started', async () => {
      await expect(backendProcess.stop()).resolves.toBeUndefined();

      expect(childStdinEnd).not.toHaveBeenCalled();
      expect(childKill).not.toHaveBeenCalled();
    });

    it('waits for the child to exit before resolving', async () => {
      await backendProcess.start(password);

      const stopped = backendProcess.stop();
      const outcome = await Promise.race([stopped.then(() => 'stopped'), Promise.resolve('still waiting')]);
      expect(outcome).toBe('still waiting');

      fireExit();
      await stopped;
    });

    it('kills a child that outlives the timeout', async () => {
      await backendProcess.start(password);
      delay.mockClear();
      delay.mockResolvedValue(undefined);

      await backendProcess.stop();

      expect(childKill).toHaveBeenCalledTimes(1);
      expect(childKill).toHaveBeenCalledWith('SIGKILL');
      expect(delay).toHaveBeenCalledTimes(1);
      expect(delay).toHaveBeenCalledWith(10_000);
    });

    it('shuts the child down once for overlapping calls, which all wait for its exit', async () => {
      await backendProcess.start(password);

      const stopped = backendProcess.stop();
      const stoppedAgain = backendProcess.stop();
      const outcome = await Promise.race([stoppedAgain.then(() => 'stopped'), Promise.resolve('still waiting')]);
      expect(outcome).toBe('still waiting');
      fireExit();
      await Promise.all([stopped, stoppedAgain]);

      expect(childStdinEnd).toHaveBeenCalledTimes(1);
      expect(childStdinEnd).toHaveBeenCalledWith();
    });

    it('holds a start made in the meantime until the child exited', async () => {
      await backendProcess.start(password);
      spawn.mockClear();

      const stopped = backendProcess.stop();
      const started = backendProcess.start(password);
      await flushStreams();
      expect(spawn).not.toHaveBeenCalled();
      fireExit();
      await stopped;

      await expect(started).resolves.toEqual(/** @satisfies {BackendStartOutcome} */ ({
        reachable: true,
        startedFrom: 'pending',
        token,
        certificateFingerprint
      }));

      expect(spawn).toHaveBeenCalledTimes(1);
      expect(spawn).toHaveBeenCalledWith(java, ['-jar', backendPath], {
        env: expect.objectContaining({TQ_DB_FILE_PATH: databasePath})
      });
    });

    it('forgets the child, so a later start spawns again', async () => {
      await backendProcess.start(password);
      const stopped = backendProcess.stop();
      fireExit();
      await stopped;
      // clears the first start's spawn call, so the assertion below can only be satisfied by the second one
      jest.clearAllMocks();

      await backendProcess.start(password);

      expect(spawn).toHaveBeenCalledTimes(1);
      expect(spawn).toHaveBeenCalledWith(java, ['-jar', backendPath], {
        env: expect.objectContaining({
          TQ_DB_FILE_PATH: databasePath,
          TQ_DB_FILE_PASSWORD_STDIN: 'true'
        })
      });
    });
  });
});
