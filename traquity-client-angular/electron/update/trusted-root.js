const path = require('node:path');

/** @typedef {import('@sigstore/protobuf-specs').TrustedRoot} TrustedRoot */

/**
 * The options this module hands to `@sigstore/tuf`'s `getTrustedRoot`.
 *
 * @typedef {Object} TrustedRootRequest
 * @property {string} mirrorURL
 * @property {string} rootPath the TUF root metadata an empty cache is seeded from
 * @property {string} cachePath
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
 * Loads GitHub's current trusted root through TUF. The TUF client walks from the newest root in `cachePath` to the newest one
 * published, and rejects on a bad signature, a rollback or expired metadata. An empty cache is seeded from `rootPath` first. The cache
 * is never re-seeded from `rootPath` while it holds a root: that would discard the newest root reached and with it the rollback
 * detection.
 *
 * @param {LoadTrustedRootOptions} options
 * @returns {Promise<TrustedRoot>}
 */
function loadTrustedRoot({getTrustedRoot, rootPath, cachePath}) {
  return getTrustedRoot({
    mirrorURL: GITHUB_TUF_MIRROR_URL,
    rootPath,
    cachePath
  });
}

module.exports = {GITHUB_TUF_ROOT_PATH, loadTrustedRoot};
