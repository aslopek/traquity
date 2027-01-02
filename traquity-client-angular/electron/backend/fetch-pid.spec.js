const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const {fetchPid} = require('./fetch-pid.js');

/** @import {HttpsRequest} from './fetch-pid.js' */

describe('fetchPid', () => {
  const certificate = '-----BEGIN CERTIFICATE-----';
  const token = 'token';

  /** @type {number} */
  let statusCode;

  /** @type {Error | null} */
  let failure;

  const resume = jest.fn(() => undefined);
  const end = jest.fn(() => undefined);
  const request = jest.fn(/** @type {HttpsRequest} */ ((_url, _options, onResponse) => {
    if (failure == null) {
      onResponse({resume, statusCode});
    }
    return {
      end,
      on: (_event, listener) => {
        if (failure != null) {
          listener(failure);
        }
      }
    };
  }));

  beforeEach(() => {
    jest.clearAllMocks();
    statusCode = 200;
    failure = null;
  });

  it('returns true for a 200', async () => {
    await expect(fetchPid(certificate, token, request)).resolves.toBe(true);
  });

  it('sends the token and accepts the given certificate only', async () => {
    await fetchPid(certificate, token, request);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      'https://127.0.0.1:23726/admin/pid',
      {
        agent: false,
        ca: certificate,  // proves only the given certificate is accepted
        allowPartialTrustChain: true,
        headers: {Authorization: 'Bearer token'}
      },
      expect.any(Function)
    );
    expect(end).toHaveBeenCalledTimes(1);
    expect(end).toHaveBeenCalledWith();
  });

  it('returns false for any other status', async () => {
    statusCode = 503;

    await expect(fetchPid(certificate, token, request)).resolves.toBe(false);
  });

  it('rejects when there is no response', async () => {
    failure = new Error('connect ECONNREFUSED 127.0.0.1:23726');

    await expect(fetchPid(certificate, token, request)).rejects.toThrow('connect ECONNREFUSED 127.0.0.1:23726');
  });
});
