import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {marked} from 'marked';
import {ReleaseNotesPipe} from './release-notes.pipe';

jest.mock('marked', (): unknown => ({marked: {parse: jest.fn()}}));

type Parse = (notes: string, options: {async: false}) => string;

describe('ReleaseNotesPipe', (): void => {
  let parse: jest.Mock<Parse>;
  let pipe: ReleaseNotesPipe;

  beforeEach((): void => {
    parse = jest.mocked(marked.parse) as unknown as jest.Mock<Parse>;
    parse.mockReset();
    parse.mockReturnValue('<h3>Added</h3>');
    pipe = new ReleaseNotesPipe();
  });

  it('answers the notes as rendered by marked', (): void => {
    expect(pipe.transform('### Added')).toBe('<h3>Added</h3>');
    expect(parse.mock.calls).toEqual([['### Added', {async: false}]]);
  });
});
