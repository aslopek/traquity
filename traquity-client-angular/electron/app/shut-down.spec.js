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

  it('stops the update download and the backend, installs without a relaunch and exits, in that order', async () => {
    await shutDown.shutDown(false);

    expect(calls).toEqual(['stopUpdateDownload()', 'stop()', 'installUpdate(false)', 'exit(0)']);
  });

  it('installs with a relaunch and relaunches when no installation started', async () => {
    await shutDown.shutDown(true);

    expect(calls).toEqual(['stopUpdateDownload()', 'stop()', 'installUpdate(true)', 'relaunch()', 'exit(0)']);
  });

  it('leaves the relaunch to an installation that started', async () => {
    installUpdate.mockImplementation(async (relaunchAfterInstall) => {
      calls.push(`installUpdate(${relaunchAfterInstall})`);
      return true;
    });

    await shutDown.shutDown(true);

    expect(calls).toEqual(['stopUpdateDownload()', 'stop()', 'installUpdate(true)', 'exit(0)']);
  });

  it('runs once for several calls', async () => {
    await Promise.all([shutDown.shutDown(false), shutDown.shutDown(true)]);
    await shutDown.shutDown(true);

    expect(calls).toEqual(['stopUpdateDownload()', 'stop()', 'installUpdate(false)', 'exit(0)']);
  });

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

  it('waits for the installation to start before exiting', async () => {
    installUpdate.mockImplementation(() => new Promise(() => undefined));

    void shutDown.shutDown(false);
    await new Promise(resolve => setImmediate(resolve));

    expect(installUpdate.mock.calls).toEqual([[false]]);
    expect(exit).not.toHaveBeenCalled();
  });

  it('skips the installation and exits with 0 when stopping the backend fails', async () => {
    stop.mockImplementation(async () => {
      throw new Error('stdin closed');
    });

    await shutDown.shutDown(false);

    expect(installUpdate).not.toHaveBeenCalled();
    expect(exit).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(0);
  });
});
