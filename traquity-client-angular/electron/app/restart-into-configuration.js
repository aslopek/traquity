/** @import {ConfigureOnNextStart} from '../config/configure-on-next-start.js' */
/** @import {ShutDown} from './shut-down.js' */

/**
 * @typedef {Object} RestartIntoConfigurationOptions
 * @property {Pick<ConfigureOnNextStart, 'request'>} configureOnNextStart
 * @property {ShutDown} shutDown
 */

/** @typedef {{restart: () => Promise<void>}} RestartIntoConfiguration */

/**
 * @param {RestartIntoConfigurationOptions} options
 * @returns {RestartIntoConfiguration}
 */
function createRestartIntoConfiguration(options) {
  const {configureOnNextStart, shutDown} = options;

  /**
   * Requests the configure screen for the next start, then shuts down with a relaunch.
   *
   * @returns {Promise<void>}
   */
  function restart() {
    configureOnNextStart.request();
    return shutDown.shutDown(true);
  }

  return {restart};
}

module.exports = {createRestartIntoConfiguration};
