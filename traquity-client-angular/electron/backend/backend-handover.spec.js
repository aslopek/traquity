const {X509Certificate} = require('node:crypto');
const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const {CERTIFICATE} = require('../testing/backend-certificates.js');
const {receiveHandover} = require('./backend-handover.js');

/** @import {BackendHandover, ReceiveHandoverOptions} from './backend-handover.js' */

describe('receiveHandover', () => {
  const certificateType = 'application/pem-certificate-chain';
  const tokenType = 'application/vnd.traquity.token';
  const token = 'mK3vQ9xT_7bLr2WcYd-8sNfHjE5uPzA1oGiVtRkX0Bw';

  const childOn = jest.fn(/** @type {ReceiveHandoverOptions['child']['on']} */ (() => undefined));
  const readBlocks = jest.fn(/** @type {ReceiveHandoverOptions['readBlocks']} */ (() => undefined));
  const delay = jest.fn(/** @type {ReceiveHandoverOptions['delay']} */ (() => new Promise(() => undefined)));

  /** @type {Promise<BackendHandover>} */
  let handover;

  beforeEach(() => {
    jest.clearAllMocks();
    handover = receiveHandover({
      child: {on: childOn},
      readBlocks,
      delay,
      log: () => undefined
    });
  });

  function handOver(/** @type {string} */ mediaType, /** @type {string} */ content) {
    const consume = readBlocks.mock.calls[0]?.[0].get(mediaType);
    if (consume == null) {
      throw new Error(`nothing consumes a block of the type ${mediaType}`);
    }
    consume(content);
  }

  function fire(/** @type {string} */ firedEvent) {
    for (const [event, listener] of childOn.mock.calls) {
      if (event === firedEvent) {
        listener();
      }
    }
  }

  it('resolves with a certificate arriving before the token', async () => {
    handOver(certificateType, CERTIFICATE.trimEnd());
    handOver(tokenType, token);

    await expect(handover).resolves.toEqual({
      status: 'received',
      // two certificates are always equal to jest, whatever they contain, so check the bytes
      certificate: expect.objectContaining({raw: new X509Certificate(CERTIFICATE).raw}),
      token
    });
  });

  it('resolves with a token arriving before the certificate', async () => {
    handOver(tokenType, token);
    handOver(certificateType, CERTIFICATE.trimEnd());

    await expect(handover).resolves.toEqual({
      status: 'received',
      certificate: expect.objectContaining({raw: new X509Certificate(CERTIFICATE).raw}),
      token
    });
  });

  it.each([
    ['text', 'not a certificate'],
    ['empty string', ''],
    ['a certificate block without a certificate', '-----BEGIN CERTIFICATE-----\nbm8gY2VydGlmaWNhdGU=\n-----END CERTIFICATE-----']
  ])('reports an invalid certificate for %s', async (_description, content) => {
    handOver(certificateType, content);

    await expect(handover).resolves.toEqual({
      status: 'invalid',
      part: 'certificate'
    });
  });

  it.each([
    ['empty string', ''],
    ['a token of another length', token.slice(1)],
    ['a token with other characters', `${token.slice(1)}é`],
    ['a token with a second line', `${token}\n${token}`]
  ])('reports an invalid token for %s', async (_description, content) => {
    handOver(tokenType, content);

    await expect(handover).resolves.toEqual({
      status: 'invalid',
      part: 'token'
    });
  });

  it.each([
    'exit',
    'error'
  ])('reports a backend as ended on %s', async event => {
    handOver(certificateType, CERTIFICATE.trimEnd());

    fire(event);

    await expect(handover).resolves.toEqual({status: 'ended'});
  });

  it('receives nothing from a backend that has ended', async () => {
    fire('exit');

    handOver(certificateType, CERTIFICATE.trimEnd());
    handOver(tokenType, token);

    await expect(handover).resolves.toEqual({status: 'ended'});
  });
});
