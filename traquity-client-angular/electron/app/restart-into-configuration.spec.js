const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const {createRestartIntoConfiguration} = require('./restart-into-configuration.js');

/** @import {RestartIntoConfiguration} from './restart-into-configuration.js' */
/** @import {ShutDown} from './shut-down.js' */

describe('restartIntoConfiguration', () => {
  /** @type {string[]} */
  let calls;
  /** @type {RestartIntoConfiguration} */
  let restartIntoConfiguration;

  const request = jest.fn(() => undefined);
  const shutDown = jest.fn(/** @type {ShutDown['shutDown']} */ (async () => undefined));

  beforeEach(() => {
    jest.clearAllMocks();
    calls = [];

    request.mockImplementation(() => {
      calls.push('request()');
    });

    shutDown.mockImplementation(async (relaunch) => {
      calls.push(`shutDown(${relaunch})`);
    });

    restartIntoConfiguration = createRestartIntoConfiguration({
      configureOnNextStart: {request},
      shutDown: {shutDown}
    });
  });

  it('requests the configure screen, then shuts down with a relaunch', async () => {
    await restartIntoConfiguration.restart();

    expect(calls).toEqual([
      'request()',
      'shutDown(true)'
    ]);
  });

  it('settles once the shutdown settles', async () => {
    shutDown.mockImplementation(() => new Promise(() => undefined));

    let settled = false;
    void restartIntoConfiguration.restart().then(() => {
      settled = true;
    });
    await new Promise(resolve => setImmediate(resolve));

    expect(settled).toBe(false);
  });
});
