const {Verifier, toTrustMaterial} = require('@sigstore/verify');
const {z} = require('zod');
const {cancelBody} = require('../download/cancel-body.js');
const {messageOf} = require('../download/error-message.js');
const {readCappedBody} = require('../download/read-capped-body.js');
const {digestOfFile} = require('../security/file-digest.js');
const {checkReleaseAttestation} = require('./release-attestation.js');

/** @import {TrustedRoot} from './trusted-root.js' */

/**
 * The subset of a `fetch` `Response` this module requires.
 *
 * @typedef {Object} AttestationsResponse
 * @property {boolean} ok
 * @property {number} status
 * @property {ReadableStream<Uint8Array> | null} body
 */

/**
 * @typedef {Object} AttestationsRequest
 * @property {AbortSignal} signal
 * @property {{Accept: string}} headers
 */

/**
 * @typedef {Object} VerifyReleaseArchiveOptions
 * @property {string} archivePath the archive as written to disk
 * @property {string} archiveName the archive's file name as the release lists it
 * @property {string} tag the release's tag
 * @property {(url: string, request: AttestationsRequest) => Promise<AttestationsResponse>} fetch
 * @property {(filePath: string) => NodeJS.ReadableStream} createReadStream
 * @property {() => Promise<TrustedRoot>} loadTrustedRoot
 * @property {AbortSignal} signal aborts the request for the attestations
 * @property {(message: string) => void} log
 */

/** @type {string} */
const LOG_PREFIX = '[update]';

/** @type {string} */
const ATTESTATIONS_URL = 'https://api.github.com/repos/aslopek/traquity/attestations';

/** @type {number} */
const MAX_ATTESTATIONS_BYTES = 4 * 1024 * 1024;

/**
 * The verifier's thresholds: GitHub's release attestations hold no transparency log entries and no signed certificate timestamps, and
 * exactly one RFC 3161 timestamp.
 *
 * @satisfies {import('@sigstore/verify').VerifierOptions}
 */
const VERIFIER_OPTIONS = {
  tlogThreshold: 0,
  ctlogThreshold: 0,
  timestampThreshold: 1
};

const attestationsResponseSchema = z.object({
  attestations: z.array(z.object({
    bundle: z.looseObject({}).nullish()
  }))
});

/**
 * Checks a downloaded release archive against GitHub's attestations of it: it passes if and only if one attestation satisfies every rule of
 * `checkReleaseAttestation`. Everything that cannot be evaluated fails the check: no attestation, an unreachable host, a malformed answer,
 * a TUF failure, an abort. The reason of every failure is logged.
 *
 * @param {VerifyReleaseArchiveOptions} options
 * @returns {Promise<boolean>} whether the archive passed
 */
async function verifyReleaseArchive(options) {
  const {archivePath, archiveName, tag, fetch, createReadStream, loadTrustedRoot, signal, log} = options;

  try {
    const digest = await digestOfFile(archivePath, 'sha256', createReadStream);

    const response = await fetch(`${ATTESTATIONS_URL}/sha256:${digest}`, {
      signal,
      headers: {
        Accept: 'application/vnd.github+json'
      }
    });

    if (!response.ok || response.body == null) {
      await cancelBody(response.body);
      log(`${LOG_PREFIX} GitHub answered HTTP ${response.status} for the attestations of ${archiveName} (sha256:${digest})`);
      return false;
    }

    const body = await readCappedBody(response.body, MAX_ATTESTATIONS_BYTES);
    const parsed = attestationsResponseSchema.safeParse(JSON.parse(body.toString('utf8')));
    if (!parsed.success) {
      log(`${LOG_PREFIX} GitHub's attestations of ${archiveName} are malformed:\n${parsed.error.message}`);
      return false;
    }

    const bundles = parsed.data.attestations.map(attestation => attestation.bundle).filter(bundle => bundle != null);
    if (bundles.length === 0) {
      log(`${LOG_PREFIX} GitHub lists no attestation with a bundle for ${archiveName} (sha256:${digest})`);
      return false;
    }

    const trustMaterial = toTrustMaterial(await loadTrustedRoot());
    const verifier = new Verifier(trustMaterial, VERIFIER_OPTIONS);

    /** @type {string[]} */
    const reasons = [];
    for (const bundleJson of bundles) {
      const result = checkReleaseAttestation({
        bundleJson,
        digest,
        tag,
        archiveName,
        trustMaterial,
        verifier
      });

      if (result.status === 'passed') {
        return true;
      }
      reasons.push(result.reason);
    }

    reasons.forEach((reason, index) =>
      log(`${LOG_PREFIX} attestation ${index + 1} of ${reasons.length} for ${archiveName} violates a rule: ${reason}`));
    return false;
  } catch (error) {
    log(`${LOG_PREFIX} the integrity check of ${archiveName} failed: ${messageOf(error)}`);
    return false;
  }
}

module.exports = {verifyReleaseArchive};
