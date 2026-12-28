import {beforeEach, describe, expect, it} from '@jest/globals';
import {Access} from '../../gen/api/third-party-access';
import {AccessDisplayNamePipe} from './access-display-name.pipe';

describe('AccessDisplayNamePipe', (): void => {
  let pipe: AccessDisplayNamePipe;

  beforeEach((): void => {
    pipe = new AccessDisplayNamePipe();
  });

  it.each<[Access, string]>([
    [Access.READ, 'Read'],
    [Access.READ_WRITE, 'Read & Write']
  ])('returns the human-readable name for %s', (access: Access, name: string): void => {
    expect(pipe.transform(access)).toBe(name);
  });
});
