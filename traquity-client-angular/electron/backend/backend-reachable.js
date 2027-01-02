const {API_HOST} = require('./backend-address.js');

/**
 * Observes, in the main process itself, whether a spawned backend became reachable. A 200 on `/admin/pid` is what
 * proves the H2 file was decrypted with the password the backend was started with: Liquibase takes a real JDBC
 * connection during context refresh, which is where H2 validates the file password, so a serving port cannot
 * happen with a wrong password.
 *
 * A response counts only over a connection using the certificate of the backend.
 *
 * The poll is the main process' own, and duplicating whatever else watches that port is the point: recording a proven
 * start must not depend on another observer being there to report reachability.
 */

/** @type {number} how often the port is probed while waiting */
const POLL_INTERVAL_MILLISECONDS = 500;

/**
 * @typedef {Object} BackendReachabilityOptions
 * @property {(certificate: string, token: string) => Promise<boolean>} fetchPid
 * @property {(milliseconds: number) => Promise<void>} delay
 * @property {(message: string) => void} log
 */

/**
 * Subset of `ChildProcess` properties required by this module.
 *
 * @typedef {Object} SpawnedProcess
 * @property {(event: 'exit' | 'error', listener: () => void) => void} on
 */

/**
 * @typedef {Object} BackendReachability
 * @property {(child: SpawnedProcess, certificate: string, token: string) => Promise<boolean>} waitUntilReachable
 */

/**
 * @param {unknown} error
 * @returns {string}
 */
function codeOf(error) {
  return error instanceof Error && 'code' in error ? String(error.code) : String(error);
}

/**
 * @param {BackendReachabilityOptions} options
 * @returns {BackendReachability}
 */
function createBackendReachability(options) {
  const {fetchPid, delay, log} = options;

  /**
   * Resolves `true` on the first reachable poll, and `false` as soon as the child ends without ever having been
   * reachable. The first outcome wins: a backend that becomes reachable and dies a moment later still counts as a
   * proven start, because the file *was* decrypted.
   *
   * @param {SpawnedProcess} child
   * @param {string} certificate the certificate to accept, as PEM
   * @param {string} token the token to send
   * @returns {Promise<boolean>}
   */
  function waitUntilReachable(child, certificate, token) {
    return new Promise(resolve => {
      let settled = false;
      /** @type {Set<string>} */
      const loggedCodes = new Set();

      /**
       * @param {boolean} reachable
       * @returns {void}
       */
      function settle(reachable) {
        if (settled) {
          return;
        }
        settled = true;
        resolve(reachable);
      }

      // 'exit' is a process that ran and ended; 'error' is one that never started - a failed spawn emits 'error' and
      // never 'exit', so listening for the latter alone would poll a port nothing will ever answer on, forever
      child.on('exit', () => settle(false));
      child.on('error', () => settle(false));

      /**
       * Logs why a request failed, once per cause. A refused connection is the ordinary state of a backend on its way up and is not logged.
       *
       * @param {unknown} error
       * @returns {false}
       */
      function reportFailure(error) {
        const code = codeOf(error);
        if (code !== 'ECONNREFUSED' && !loggedCodes.has(code)) {
          loggedCodes.add(code);
          log(`[backend] No trusted connection to ${API_HOST} (${code}). Another program may occupy the port.`);
        }
        return false;
      }

      /**
       * @returns {Promise<void>}
       */
      async function poll() {
        while (!settled) {
          if (await fetchPid(certificate, token).catch(reportFailure)) {
            settle(true);
            return;
          }
          if (settled) {
            return;
          }
          await delay(POLL_INTERVAL_MILLISECONDS);
        }
      }

      poll().catch(() => settle(false));
    });
  }

  return {waitUntilReachable};
}

module.exports = {createBackendReachability};
