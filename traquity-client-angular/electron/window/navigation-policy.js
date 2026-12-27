const {BlockList} = require('node:net');

/**
 * The two decisions made about a URL a renderer hands to the main process: whether the operating system may be asked
 * to open it, and whether the window may navigate to it.
 *
 * Both are default-deny, and both exist because the URLs in question are not this app's own strings. A renderer
 * displays what a database, an HTTP response or a user typed, so a link's target is data - and a URL handed to the
 * shell is opened by whatever the OS has registered for its scheme, which for `file:` is 'run this'. A navigation is
 * the same problem one level up: a window that leaves its own document keeps the preload's bridge, so the page it
 * lands on inherits every IPC channel this app exposes.
 *
 * Anything unparsable is refused rather than guessed at, which is what makes these two total functions over strings.
 */

/**
 * Resolves a hostname the way the operating system does. An IP address resolves to itself.
 *
 * @typedef {(hostname: string) => Promise<{address: string, family: number}[]>} HostnameLookup
 */

/**
 * The schemes the OS may be asked to open. Deliberately short: a browser is the only intended target, and every
 * scheme beyond these two - `file:`, `javascript:`, `smb:`, and the OS-specific handlers that come and go - is a way
 * to reach something other than a browser.
 *
 * @type {string[]}
 */
const OPENABLE_PROTOCOLS = ['https:'];

/**
 * @param {string} candidate
 * @returns {URL | null}
 */
function parsed(candidate) {
  try {
    return new URL(candidate);
  } catch {
    return null;
  }
}

/**
 * The addresses that lead back to this machine. Beside the loopback addresses these are the unspecified ones, which most operating systems
 * connect to the machine itself.
 *
 * @type {BlockList}
 */
const LOCAL_ADDRESSES = new BlockList();
LOCAL_ADDRESSES.addSubnet('127.0.0.0', 8, 'ipv4');
LOCAL_ADDRESSES.addAddress('0.0.0.0', 'ipv4');
LOCAL_ADDRESSES.addAddress('::1', 'ipv6');
LOCAL_ADDRESSES.addAddress('::', 'ipv6');

/**
 * Whether a URL's host is this machine. A host that does not resolve is not: there is nothing local to reach, and behind a proxy that
 * resolves names itself it is the ordinary case for every remote host.
 *
 * @param {URL} url
 * @param {HostnameLookup} lookup
 * @returns {Promise<boolean>}
 */
async function isLocal(url, lookup) {
  // an IPv6 address is in brackets, and a name may end in the dot of the DNS root
  const hostname = url.hostname.replace(/^\[|\]$|\.$/g, '');
  // browsers resolve these names to a loopback address themselves, whatever the operating system says
  if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    return true;
  }
  const addresses = await lookup(hostname).catch(() => []);
  return addresses.some(({address, family}) => LOCAL_ADDRESSES.check(address, family === 6 ? 'ipv6' : 'ipv4'));
}

/**
 * Whether this URL may be handed to the OS to open. A URL leading back to this machine may not: a browser opening it would pass whatever
 * the URL holds to a local program.
 *
 * @param {string} candidate
 * @param {HostnameLookup} lookup
 * @returns {Promise<boolean>}
 */
async function isOpenableExternally(candidate, lookup) {
  const url = parsed(candidate);
  return url != null && OPENABLE_PROTOCOLS.includes(url.protocol) && !await isLocal(url, lookup);
}

/**
 * Whether a navigation target is still the document it was given, query string and fragment aside - which is what an
 * in-app router changes and what a reload preserves.
 *
 * @param {string} candidate
 * @param {string} documentUrl
 * @returns {boolean}
 */
function isSameDocument(candidate, documentUrl) {
  const target = parsed(candidate);
  const own = parsed(documentUrl);
  if (target == null || own == null) {
    return false;
  }
  target.search = '';
  target.hash = '';
  own.search = '';
  own.hash = '';
  return target.href === own.href;
}

module.exports = {isOpenableExternally, isSameDocument, OPENABLE_PROTOCOLS};
