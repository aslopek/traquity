const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const {createStdoutChannel} = require('./stdout-channel.js');

describe('stdoutChannel', () => {
  const consume = jest.fn(/** @type {(content: string) => void} */ (() => undefined));

  /** @type {import('node:stream').Transform} */
  let channel;

  beforeEach(() => {
    jest.clearAllMocks();
    channel = createStdoutChannel(new Map([['text/plain', consume]]));
  });

  /**
   * @param {(string | Buffer)[]} chunks the output, split the way it arrives
   * @returns {Promise<Buffer>} what the channel gave out as log
   */
  async function logOf(...chunks) {
    for (const chunk of chunks) {
      channel.write(chunk);
    }
    channel.end();
    return Buffer.concat(await channel.toArray());
  }

  it('gives out the lines before and after a block', async () => {
    const log = await logOf(
      'a1\na2\n===== OPENING TRAQUITY HANDOVER text/plain =====\nc1\n===== CLOSING TRAQUITY HANDOVER =====\nb1\nb2\n'
    );

    expect(log.toString()).toBe('a1\na2\nb1\nb2\n');
  });

  it('hands the content of a block to the consumer of its media type', async () => {
    await logOf('a1\n===== OPENING TRAQUITY HANDOVER text/plain =====\nc1\nc2\n===== CLOSING TRAQUITY HANDOVER =====\nb1\n');

    expect(consume).toHaveBeenCalledTimes(1);
    expect(consume).toHaveBeenCalledWith('c1\nc2');
  });

  it('reads a block that arrives byte by byte', async () => {
    const output = 'a1\n===== OPENING TRAQUITY HANDOVER text/plain =====\nc1\n===== CLOSING TRAQUITY HANDOVER =====\nb1\n';

    const log = await logOf(...output);

    expect(log.toString()).toBe('a1\nb1\n');
    expect(consume).toHaveBeenCalledTimes(1);
    expect(consume).toHaveBeenCalledWith('c1');
  });

  it('reads a block with Windows line breaks', async () => {
    const log = await logOf(
      'a1\r\n===== OPENING TRAQUITY HANDOVER text/plain =====\r\nc1\r\nc2\r\n===== CLOSING TRAQUITY HANDOVER =====\r\nb1\r\n'
    );

    expect(log.toString()).toBe('a1\r\nb1\r\n');
    expect(consume).toHaveBeenCalledTimes(1);
    expect(consume).toHaveBeenCalledWith('c1\nc2');
  });

  it('discards a block of a media type without a consumer', async () => {
    const log = await logOf('a1\n===== OPENING TRAQUITY HANDOVER text/html =====\nc1\n===== CLOSING TRAQUITY HANDOVER =====\nb1\n');

    expect(log.toString()).toBe('a1\nb1\n');
    expect(consume).not.toHaveBeenCalled();
  });

  it('discards every later block of a media type', async () => {
    const log = await logOf(
      '===== OPENING TRAQUITY HANDOVER text/plain =====\nfirst\n===== CLOSING TRAQUITY HANDOVER =====\na1\n',
      '===== OPENING TRAQUITY HANDOVER text/plain =====\nsecond\n===== CLOSING TRAQUITY HANDOVER =====\nb1\n'
    );

    expect(log.toString()).toBe('a1\nb1\n');
    expect(consume).toHaveBeenCalledTimes(1);
    expect(consume).toHaveBeenCalledWith('first');
  });

  it('hands over a block of the largest size allowed', async () => {
    const content = 'c'.repeat(16 * 1024 - 1);

    await logOf(`===== OPENING TRAQUITY HANDOVER text/plain =====\n${content}\n===== CLOSING TRAQUITY HANDOVER =====\n`);

    expect(consume).toHaveBeenCalledTimes(1);
    expect(consume).toHaveBeenCalledWith(content);
  });

  it('discards a block that is too large and every later block of its media type', async () => {
    const content = 'c'.repeat(16 * 1024);

    const log = await logOf(
      `a1\n===== OPENING TRAQUITY HANDOVER text/plain =====\n${content}\n===== CLOSING TRAQUITY HANDOVER =====\nb1\n`,
      '===== OPENING TRAQUITY HANDOVER text/plain =====\nsecond\n===== CLOSING TRAQUITY HANDOVER =====\nb2\n'
    );

    expect(log.toString()).toBe('a1\nb1\nb2\n');
    expect(consume).not.toHaveBeenCalled();
  });

  it('hands over nothing for a block without an end', async () => {
    const log = await logOf('a1\n===== OPENING TRAQUITY HANDOVER text/plain =====\nc1\nc2');

    expect(log.toString()).toBe('a1\n');
    expect(consume).not.toHaveBeenCalled();
  });

  it('treats a marker that is only part of a line as log', async () => {
    const output = 'a1 ===== OPENING TRAQUITY HANDOVER text/plain =====\n===== OPENING TRAQUITY HANDOVER text/plain ===== b1\n';

    const log = await logOf(output);

    expect(log.toString()).toBe(output);
    expect(consume).not.toHaveBeenCalled();
  });

  it('logs a last line without a line break', async () => {
    const log = await logOf('a1\nb1');

    expect(log.toString()).toBe('a1\nb1');
  });

  it('logs content that is not valid UTF-8 as-is', async () => {
    const output = Buffer.from([0x61, 0xfc, 0xff, 0x0a]);

    const log = await logOf(output.subarray(0, 2), output.subarray(2));

    expect(log).toEqual(output);
  });
});
