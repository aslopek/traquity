/** @import {BackendProcess} from '../backend/backend-process.js' */
/** @import {ConfigureOnNextStart} from '../config/configure-on-next-start.js' */

/**
 * @typedef {Object} RestartIntoConfigurationOptions
 * @property {Pick<ConfigureOnNextStart, 'request'>} configureOnNextStart
 * @property {() => Promise<void>} stopUpdateDownload aborts a running update download and waits for it to end
 * @property {Pick<BackendProcess, 'stop'>} backendProcess
 * @property {Pick<import('electron').App, 'relaunch' | 'exit'>} app
 */

/** @typedef {{restart: () => Promise<void>}} RestartIntoConfiguration */

/**
 * @param {RestartIntoConfigurationOptions} options
 * @returns {RestartIntoConfiguration}
 */
function createRestartIntoConfiguration(options) {
  const {configureOnNextStart, stopUpdateDownload, backendProcess, app} = options;

  /**
   * `app.exit(0)` does not fire `window-all-closed`, so a running update download and the backend are stopped here,
   * before it. An update download left running would leave its staging file behind. A backend left running holds the
   * port and the H2 file the relaunched instance needs. The relaunch waits for that shutdown: a backend killed
   * mid-write loses what MVStore had not flushed.
   *
   * @returns {Promise<void>}
   */
  async function restart() {
    configureOnNextStart.request();
    await stopUpdateDownload();
    await backendProcess.stop();
    app.relaunch();
    app.exit(0);
  }

  return {restart};
}

module.exports = {createRestartIntoConfiguration};
