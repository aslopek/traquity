const {z} = require('zod');
const {certificateSchema} = require('./backend-trust.js');

/** @import {X509Certificate} from 'node:crypto' */
/** @import {SpawnedProcess} from './backend-reachable.js' */

/**
 * Receives data handed over by the backend in marked blocks of its output. Never logs the received data.
 */

/** @type {string} the media type of the block containing the backend's TLS certificate */
const CERTIFICATE_TYPE = 'application/pem-certificate-chain';

/** @type {string} the media type of the block containing the client token */
const TOKEN_TYPE = 'application/vnd.traquity.token';

/** 256 bits as unpadded base64url */
const tokenSchema = z.string().regex(/^[\w-]{43}$/);

/** @type {number} how long a handover may take before assuming it is missing */
const OVERDUE_MILLISECONDS = 30_000;

/**
 * Result of a handover: all parts were received, at least one of them was unusable, or the backend ended before everything was received.
 *
 * @typedef {{status: 'received', certificate: X509Certificate, token: string}
 *   | {status: 'invalid', part: 'certificate' | 'token'}
 *   | {status: 'ended'}} BackendHandover
 */

/**
 * @typedef {Object} ReceiveHandoverOptions
 * @property {SpawnedProcess} child
 * @property {(consumers: ReadonlyMap<string, (content: string) => void>) => void} readBlocks starts reading the output of the backend.
 *   Takes per media type what consumes the content of its first block.
 * @property {(milliseconds: number) => Promise<void>} delay
 * @property {(message: string) => void} log
 */

/**
 * Waits for the certificate and the token of a backend, in whichever order they arrive.
 *
 * @param {ReceiveHandoverOptions} options
 * @returns {Promise<BackendHandover>} pending for as long as a running backend has not handed over both
 */
function receiveHandover(options) {
  const {child, readBlocks, delay, log} = options;

  return new Promise(resolve => {
    /** @type {X509Certificate | null} */
    let certificate = null;
    /** @type {string | null} */
    let token = null;
    let settled = false;

    /**
     * @param {BackendHandover} handover
     * @returns {void}
     */
    function settle(handover) {
      settled = true;
      resolve(handover);
    }

    /**
     * @param {string} content
     * @returns {void}
     */
    function receiveCertificate(content) {
      certificate = certificateSchema.safeParse(content).data ?? null;
      if (certificate == null) {
        settle({
          status: 'invalid',
          part: 'certificate'
        });
      } else if (token != null) {
        settle({
          status: 'received',
          certificate,
          token
        });
      }
    }

    /**
     * @param {string} content
     * @returns {void}
     */
    function receiveToken(content) {
      token = tokenSchema.safeParse(content).data ?? null;
      if (token == null) {
        settle({
          status: 'invalid',
          part: 'token'
        });
      } else if (certificate != null) {
        settle({
          status: 'received',
          certificate,
          token
        });
      }
    }

    child.on('exit', () => settle({status: 'ended'}));
    child.on('error', () => settle({status: 'ended'}));
    readBlocks(new Map([
      [CERTIFICATE_TYPE, receiveCertificate],
      [TOKEN_TYPE, receiveToken]
    ]));

    void delay(OVERDUE_MILLISECONDS).then(() => {
      if (!settled) {
        const missing = certificate == null ? 'certificate' : 'token';
        log(`[backend] The backend has not handed over a ${missing}, so the app does not connect to it.`);
      }
    });
  });
}

module.exports = {receiveHandover};
