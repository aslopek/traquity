import {beforeEach, describe, expect, it} from '@jest/globals';
import {PlatformLabelPipe} from './platform-label.pipe';

describe('PlatformLabelPipe', (): void => {
  let pipe: PlatformLabelPipe;

  beforeEach((): void => {
    pipe = new PlatformLabelPipe();
  });

  it.each([
    ['win32', 'Windows'],
    ['darwin', 'macOS'],
    ['linux', 'Linux']
  ])('labels %s as %s', (platform: string, label: string): void => {
    expect(pipe.transform(platform)).toBe(label);
  });

  it('returns a platform without a label unchanged', (): void => {
    expect(pipe.transform('freebsd')).toBe('freebsd');
  });
});
