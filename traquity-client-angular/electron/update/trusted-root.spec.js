const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const fs = require('node:fs');
const path = require('node:path');
const {TrustedRoot} = require('@sigstore/protobuf-specs');
const {GITHUB_TUF_ROOT_PATH, loadTrustedRoot} = require('./trusted-root.js');

/** @import {LoadTrustedRootOptions} from './trusted-root.js' */

describe('loadTrustedRoot', () => {
  const rootPath = '/app/electron/update/github-tuf-root.json';
  const cachePath = '/home/user/traquity/tuf';

  /** @type {TrustedRoot} */
  let trustedRoot;
  const getTrustedRoot = jest.fn(/** @type {LoadTrustedRootOptions['getTrustedRoot']} */ (() => Promise.resolve(trustedRoot)));

  beforeEach(() => {
    jest.clearAllMocks();
    trustedRoot = TrustedRoot.fromJSON({
      mediaType: 'application/vnd.dev.sigstore.trustedroot+json;version=0.1'
    });
    getTrustedRoot.mockImplementation(() => Promise.resolve(trustedRoot));
  });

  it('answers the trusted root the TUF client loaded', async () => {
    const loaded = await loadTrustedRoot({getTrustedRoot, rootPath, cachePath});

    expect(loaded).toEqual({
      mediaType: 'application/vnd.dev.sigstore.trustedroot+json;version=0.1',
      tlogs: [],
      certificateAuthorities: [],
      ctlogs: [],
      timestampAuthorities: []
    });
    expect(loaded).toBe(trustedRoot);
  });

  it('loads from GitHub\'s TUF repository with the given root and cache, re-seeding the cache from the given root', async () => {
    await loadTrustedRoot({getTrustedRoot, rootPath, cachePath});

    expect(getTrustedRoot.mock.calls).toEqual([[{
      mirrorURL: 'https://tuf-repo.github.com',
      rootPath: '/app/electron/update/github-tuf-root.json',
      cachePath: '/home/user/traquity/tuf',
      forceInit: true
    }]]);
  });

  it('rejects with the TUF client\'s rejection', async () => {
    const rejection = new Error('expired metadata');
    getTrustedRoot.mockRejectedValue(rejection);

    await expect(loadTrustedRoot({getTrustedRoot, rootPath, cachePath})).rejects.toBe(rejection);
  });
});

