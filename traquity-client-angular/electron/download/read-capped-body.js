const {Readable, Writable} = require('node:stream');
const {pipeline} = require('node:stream/promises');

/**
 * Collects a response body into memory, ending the read with an error as soon as `maxBytes` is passed.
 *
 * @param {ReadableStream<Uint8Array>} body
 * @param {number} maxBytes
 * @returns {Promise<Buffer>} the whole body
 */
async function readCappedBody(body, maxBytes) {
  /** @type {Buffer[]} */
  const chunks = [];
  let totalBytes = 0;

  await pipeline(Readable.fromWeb(/** @type {import('node:stream/web').ReadableStream} */ (body)), new Writable({
    write(chunk, _encoding, callback) {
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        callback(new Error(`Body exceeded ${maxBytes} bytes`));
        return;
      }
      chunks.push(chunk);
      callback(null);
    }
  }));

  return Buffer.concat(chunks);
}

module.exports = {readCappedBody};
