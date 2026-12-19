const {messageOf} = require('../download/error-message.js');

/** @import {BackendProcess} from '../backend/backend-process.js' */

/**
 * @typedef {Object} ShutDownOptions
 * @property {() => Promise<void>} stopUpdateDownload aborts a running update download and waits for it to end
 * @property {Pick<BackendProcess, 'stop'>} backendProcess
 * @property {(relaunch: boolean) => Promise<boolean>} installUpdate starts the installation of an unpacked update, which then starts the
 *   new version if `relaunch` is set. Resolves to whether an installation started.
 * @property {Pick<import('electron').App, 'relaunch' | 'exit'>} app
 * @property {(message: string) => void} log
 */

/** @typedef {{shutDown: (relaunch: boolean) => Promise<void>}} ShutDown */

/**
 * @param {ShutDownOptions} options
 * @returns {ShutDown}
 */
function createShutDown(options) {
  const {stopUpdateDownload, backendProcess, installUpdate, app, log} = options;

  /** @type {Promise<void> | null} */
  let running = null;

  /**
   * Stops a running update download and the backend, starts the installation of an unpacked update, then exits with 0. A step that fails
   * is logged and skips the steps after it. With `relaunch`, the app starts again: through the installed update, or through
   * `app.relaunch()` without one.
   * Runs once: every further call answers the promise of the first, whatever its `relaunch`.
   *
   * @param {boolean} relaunch
   * @returns {Promise<void>}
   */
  function shutDown(relaunch) {
    running ??= run(relaunch);
    return running;
  }

  /**
   * @param {boolean} relaunch
   * @returns {Promise<void>}
   */
  async function run(relaunch) {
    try {
      await stopUpdateDownload();
      await backendProcess.stop();
      const installing = await installUpdate(relaunch);
      if (relaunch && !installing) {
        app.relaunch();
      }
    } catch (error) {
      log(`[shutdown] the shutdown failed: ${messageOf(error)}`);
    } finally {
      app.exit(0);
    }
  }

  return {shutDown};
}

module.exports = {createShutDown};
