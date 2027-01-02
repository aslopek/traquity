const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const {isOpenableExternally, isSameDocument} = require('./navigation-policy.js');

/** @import {HostnameLookup} from './navigation-policy.js' */

describe('isOpenableExternally', () => {
  const lookup = jest.fn(/** @type {HostnameLookup} */ (async () => []));

  beforeEach(() => {
    jest.clearAllMocks();
    lookup.mockResolvedValue([{address: '140.82.121.4', family: 4}]);
  });

  it('opens an https URL', async () => {
    await expect(isOpenableExternally('https://github.com/', lookup)).resolves.toBe(true);
  });

  it.each([
    ['a plain http URL', 'http://example.com/'],
    ['a file URL', 'file:///C:/Windows/System32/calc.exe'],
    ['a javascript URL', 'javascript:fetch("https://example.invalid")'],
    ['an OS-specific handler scheme', 'ms-msdt:/id PCWDiagnostic'],
    ['a UNC path', '\\\\attacker.invalid\\share\\payload.exe'],
    ['a string that is no URL at all', 'not a url'],
    ['an empty string', '']
  ])('refuses %s', async (_description, candidate) => {
    await expect(isOpenableExternally(candidate, lookup)).resolves.toBe(false);

    expect(lookup).not.toHaveBeenCalled();
  });

  it('looks up the host of the URL', async () => {
    await isOpenableExternally('https://user@github.com.:8443/path?query', lookup);

    expect(lookup).toHaveBeenCalledTimes(1);
    expect(lookup).toHaveBeenCalledWith('github.com');
  });

  it('looks up an IPv6 address without its brackets', async () => {
    await isOpenableExternally('https://[::1]:8080/', lookup);

    expect(lookup).toHaveBeenCalledTimes(1);
    expect(lookup).toHaveBeenCalledWith('::1');
  });

  it.each([
    {address: '127.0.0.1', family: 4},
    {address: '127.8.9.10', family: 4},
    {address: '0.0.0.0', family: 4},
    {address: '::1', family: 6},
    {address: '::', family: 6},
    {address: '::ffff:127.0.0.1', family: 6}
  ])('refuses a host that resolves to $address', async resolved => {
    lookup.mockResolvedValue([resolved]);

    await expect(isOpenableExternally('https://example.com/', lookup)).resolves.toBe(false);
  });

  it('refuses a host that resolves to a loopback address among others', async () => {
    lookup.mockResolvedValue([
      {address: '140.82.121.4', family: 4},
      {address: '::1', family: 6}
    ]);

    await expect(isOpenableExternally('https://example.com/', lookup)).resolves.toBe(false);
  });

  it.each([
    'https://localhost:23726/',
    'https://LOCALHOST/',
    'https://localhost./',
    'https://app.localhost/'
  ])('refuses %s whatever it resolves to', async candidate => {
    await expect(isOpenableExternally(candidate, lookup)).resolves.toBe(false);
  });

  it('opens a host that cannot be resolved', async () => {
    lookup.mockRejectedValue(new Error('getaddrinfo ENOTFOUND example.com'));

    await expect(isOpenableExternally('https://example.com/', lookup)).resolves.toBe(true);
  });
});

describe('isSameDocument', () => {
  const documentUrl = 'file:///C:/app/index.html';

  it('admits the document itself', () => {
    expect(isSameDocument(documentUrl, documentUrl)).toBe(true);
  });

  it('admits the document with a fragment the router appended', () => {
    expect(isSameDocument(`${documentUrl}#/portfolio/1`, documentUrl)).toBe(true);
  });

  it('admits the document with a query string', () => {
    expect(isSameDocument(`${documentUrl}?reload=1`, documentUrl)).toBe(true);
  });

  it('refuses a remote origin', () => {
    expect(isSameDocument('https://attacker.invalid/', documentUrl)).toBe(false);
  });

  it('refuses another file in the same directory', () => {
    expect(isSameDocument('file:///C:/app/other.html', documentUrl)).toBe(false);
  });

  it('refuses a path that only starts with the document path', () => {
    expect(isSameDocument(`${documentUrl}.evil`, documentUrl)).toBe(false);
  });

  it('refuses a string that is no URL at all', () => {
    expect(isSameDocument('index.html', documentUrl)).toBe(false);
  });
});
