const path = require('node:path');

/** @typedef {import('@sigstore/protobuf-specs').TrustedRoot} TrustedRoot */

/**
 * The options this module hands to `@sigstore/tuf`'s `getTrustedRoot`.
 *
 * @typedef {Object} TrustedRootRequest
 * @property {string} mirrorURL
 * @property {string} rootPath the TUF root metadata copied over the cached root before every load
 * @property {string} cachePath
 * @property {boolean} forceInit
 */

/**
 * @typedef {Object} LoadTrustedRootOptions
 * @property {(request: TrustedRootRequest) => Promise<TrustedRoot>} getTrustedRoot `@sigstore/tuf`'s
 * @property {string} rootPath
 * @property {string} cachePath the directory the TUF metadata is kept in between loads
 */

/** @type {string} */
const GITHUB_TUF_MIRROR_URL = 'https://tuf-repo.github.com';

/**
 * GitHub's TUF root metadata as published at `https://tuf-repo.github.com/10.root.json`, byte for byte.
 *
 * @type {string}
 */
const GITHUB_TUF_ROOT_PATH = path.join(__dirname, 'github-tuf-root.json');

/**
 * Loads GitHub's current trusted root through TUF. Every load starts from `rootPath`: the cached root is replaced with it first, so
 * nothing written to `cachePath` can change the root of trust. The TUF client walks from there to the newest root published, and
 * rejects on a bad signature, a rollback or expired metadata. Cached timestamp, snapshot and targets metadata are used only if they
 * verify against the root reached.
 *
 * @param {LoadTrustedRootOptions} options
 * @returns {Promise<TrustedRoot>}
 */
function loadTrustedRoot({getTrustedRoot, rootPath, cachePath}) {
  return getTrustedRoot({
    mirrorURL: GITHUB_TUF_MIRROR_URL,
    rootPath,
    cachePath,
    forceInit: true
  });
}

module.exports = {GITHUB_TUF_ROOT_PATH, loadTrustedRoot};
