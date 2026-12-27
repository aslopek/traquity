const {Transform} = require('node:stream');

/**
 * Splits the standard output of a backend into log and marked blocks. A block is a start marker line defining the media type of the
 * content, the content lines and an end marker line:
 *
 * ```
 * ===== OPENING TRAQUITY HANDOVER text/plain =====
 * content
 * ===== CLOSING TRAQUITY HANDOVER =====
 * ```
 *
 * A marker counts only as a whole line. Blocks may hold secrets, so neither their lines nor their markers are ever part of the log.
 * `architecture/security.md`, ADR-003, has the reasoning.
 */

/** @type {RegExp} */
const START_MARKER = /^===== OPENING TRAQUITY HANDOVER (.+) =====$/;

/** @type {string} */
const END_MARKER = '===== CLOSING TRAQUITY HANDOVER =====';

/** @type {number} */
const LINE_FEED = 0x0a;

/** @type {number} the most bytes the content lines of a block may have, line breaks included */
const MAX_BLOCK_SIZE = 16 * 1024;

/**
 * @typedef {Object} OpenBlock
 * @property {((content: string) => void) | null} consume null for a block that is discarded
 * @property {string[]} lines
 * @property {number} size of the lines in bytes, line breaks included
 */

/**
 * @typedef {Object} SplitOutput
 * @property {Buffer[]} lines the finished lines, each with its line break
 * @property {Buffer} rest what follows the last line break
 */

/**
 * Splits output after each of its line breaks.
 *
 * @param {Buffer} output
 * @returns {SplitOutput}
 */
function splitLines(output) {
  /** @type {Buffer[]} */
  const lines = [];
  let rest = output;
  while (rest.includes(LINE_FEED)) {
    const lineLength = rest.indexOf(LINE_FEED) + 1;
    lines.push(rest.subarray(0, lineLength));
    rest = rest.subarray(lineLength);
  }
  return {
    lines,
    rest
  };
}

/**
 * Creates a stream that consumes standard output and gives out the log, byte for byte.
 *
 * @param {ReadonlyMap<string, (content: string) => void>} consumers per media type, what consumes the content of its first block. Later
 *   blocks of the type and blocks of any other type are discarded. So is a block larger than `MAX_BLOCK_SIZE`, which still counts as the
 *   first of its type.
 * @returns {Transform}
 */
function createStdoutChannel(consumers) {
  /** @type {Map<string, (content: string) => void>} */
  const waitingConsumers = new Map(consumers);
  /** @type {Buffer} the line whose end has not arrived yet */
  let unfinishedLine = Buffer.alloc(0);
  /** @type {OpenBlock | null} */
  let block = null;

  /**
   * @param {Buffer} line with its line break, if it has one
   * @returns {Buffer | null} what of the line is log
   */
  function readLine(line) {
    const text = line.toString('utf8').replace(/\r?\n$/, '');

    if (block != null) {
      if (text === END_MARKER) {
        block.consume?.(block.lines.join('\n'));
        block = null;
      } else if (block.consume != null) {
        block.lines.push(text);
        block.size += line.length;
        if (block.size > MAX_BLOCK_SIZE) {
          block.consume = null;
          block.lines = [];
        }
      }
      return null;
    }

    const mediaType = START_MARKER.exec(text)?.[1];
    if (mediaType == null) {
      return line;
    }
    block = {
      consume: waitingConsumers.get(mediaType) ?? null,
      lines: [],
      size: 0
    };
    waitingConsumers.delete(mediaType);
    return null;
  }

  return new Transform({
    transform(chunk, _encoding, callback) {
      const {lines, rest} = splitLines(Buffer.concat([unfinishedLine, chunk]));
      for (const line of lines) {
        const log = readLine(line);
        if (log != null) {
          this.push(log);
        }
      }
      unfinishedLine = rest;
      callback();
    },
    flush(callback) {
      callback(null, readLine(unfinishedLine));
    }
  });
}

module.exports = {createStdoutChannel};
