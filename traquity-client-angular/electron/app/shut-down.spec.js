const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const {createShutDown} = require('./shut-down.js');

/** @import {ShutDown, ShutDownOptions} from './shut-down.js' */

describe('shutDown', () => {
  /** @type {string[]} */
  let calls;
  /** @type {ShutDown} */
  let shutDown;

  const stopUpdateDownload = jest.fn(/** @type {ShutDownOptions['stopUpdateDownload']} */ (async () => undefined));
  const stop = jest.fn(/** @type {ShutDownOptions['backendProcess']['stop']} */ (async () => undefined));
  const installUpdate = jest.fn(/** @type {ShutDownOptions['installUpdate']} */ (async () => false));
  const relaunch = jest.fn(() => undefined);
  const exit = jest.fn(/** @type {(code?: number) => void} */ (() => undefined));
  const log = jest.fn(/** @type {ShutDownOptions['log']} */ (() => undefined));

  beforeEach(() => {
    jest.clearAllMocks();
    calls = [];

    stopUpdateDownload.mockImplementation(async () => {
      calls.push('stopUpdateDownload()');
    });

    stop.mockImplementation(async () => {
      calls.push('stop()');
    });

    installUpdate.mockImplementation(async (relaunchAfterInstall) => {
      calls.push(`installUpdate(${relaunchAfterInstall})`);
      return false;
    });

    relaunch.mockImplementation(() => {
      calls.push('relaunch()');
    });

    exit.mockImplementation((code) => {
      calls.push(`exit(${code})`);
    });

    shutDown = createShutDown({
      stopUpdateDownload,
      backendProcess: {stop},
      installUpdate,
      app: {relaunch, exit},
      log
    });
  });

  it('stops the update download and the backend, starts the installer without a relaunch and exits, in that order', async () => {
    await shutDown.shutDown(false);

    expect(calls).toEqual([
      'stopUpdateDownload()',
      'stop()',
      'installUpdate(false)',
      'exit(0)'
    ]);
  });

  it('passes the relaunch to the installer and calls relaunch when no installer was started', async () => {
    await shutDown.shutDown(true);

    expect(calls).toEqual([
      'stopUpdateDownload()',
      'stop()',
      'installUpdate(true)',
      'relaunch()',
      'exit(0)'
    ]);
  });

  it('exits without calling relaunch when the update installer was started', async () => {
    installUpdate.mockImplementation(async (relaunchAfterInstall) => {
      calls.push(`installUpdate(${relaunchAfterInstall})`);
      return true;
    });

    await shutDown.shutDown(true);

    expect(calls).toEqual([
      'stopUpdateDownload()',
      'stop()',
      'installUpdate(true)',
      'exit(0)'
    ]);
  });

  it.each(([
    false,
    true
  ]))('runs once for several calls and uses the relaunch of the first: %s',
    async (relaunch) => {
      // arrange: two calls while the first run is in flight, awaited until it has ended
      await Promise.all([
        shutDown.shutDown(relaunch),
        shutDown.shutDown(!relaunch)
      ]);

      // act: a call on the finished shutdown; it must not start a second run
      await shutDown.shutDown(!relaunch);

      expect(calls).toEqual([
        'stopUpdateDownload()',
        'stop()',
        `installUpdate(${relaunch})`,
        ...(relaunch ? ['relaunch()'] : []),
        'exit(0)'
      ]);
    }
  );

  it('waits for the update download to end before stopping the backend', async () => {
    stopUpdateDownload.mockImplementation(() => new Promise(() => undefined));

    void shutDown.shutDown(false);
    await new Promise(resolve => setImmediate(resolve));

    expect(stop).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
  });

  it('waits for the backend before installing and exiting', async () => {
    stop.mockImplementation(() => new Promise(() => undefined));

    void shutDown.shutDown(false);
    await new Promise(resolve => setImmediate(resolve));

    expect(installUpdate).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
  });

  it('waits for the installer to start before exiting', async () => {
    installUpdate.mockImplementation(() => new Promise(() => undefined));

    void shutDown.shutDown(false);
    await new Promise(resolve => setImmediate(resolve));

    expect(installUpdate.mock.calls).toEqual([[false]]);
    expect(exit).not.toHaveBeenCalled();
  });

  it('skips the installer and exits with 0 when stopping the backend fails', async () => {
    stop.mockImplementation(async () => {
      throw new Error('stdin closed');
    });

    await shutDown.shutDown(false);

    expect(installUpdate).not.toHaveBeenCalled();
    expect(exit).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(0);
  });
});
