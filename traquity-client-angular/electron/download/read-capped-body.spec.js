const {describe, expect, it} = require('@jest/globals');
const {readCappedBody} = require('./read-capped-body.js');

/** @type {(chunks: Buffer[]) => ReadableStream<Uint8Array>} */
const streamOf = chunks => new ReadableStream({
  start(controller) {
    chunks.forEach(chunk => controller.enqueue(chunk));
    controller.close();
  }
});

describe('readCappedBody', () => {
  it('collects a body arriving in several chunks', async () => {
    const body = streamOf([
      Buffer.from('first,'),
      Buffer.from('second')
    ]);

    await expect(readCappedBody(body, 64)).resolves.toEqual(Buffer.from('first,second'));
  });

  it('collects a body of exactly the cap', async () => {
    const body = streamOf([
      Buffer.alloc(10, 0x61),
      Buffer.alloc(6, 0x62)
    ]);

    await expect(readCappedBody(body, 16)).resolves.toEqual(Buffer.from('aaaaaaaaaabbbbbb'));
  });

  it('collects an empty body', async () => {
    await expect(readCappedBody(streamOf([]), 16)).resolves.toEqual(Buffer.alloc(0));
  });

  it('rejects a body one byte over the cap', async () => {
    const body = streamOf([
      Buffer.alloc(10, 0x61),
      Buffer.alloc(7, 0x62)
    ]);

    await expect(readCappedBody(body, 16)).rejects.toThrow('Body exceeded 16 bytes');
  });

  it('rejects a body that never ends', async () => {
    const body = new ReadableStream({
      pull(controller) {
        controller.enqueue(Buffer.alloc(16, 0x61));
      }
    });

    await expect(readCappedBody(body, 16)).rejects.toThrow('Body exceeded 16 bytes');
  });
});
