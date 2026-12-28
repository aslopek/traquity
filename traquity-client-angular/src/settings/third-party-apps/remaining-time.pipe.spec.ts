import {beforeEach, describe, expect, it} from '@jest/globals';
import {RemainingTimePipe} from './remaining-time.pipe';

describe('RemainingTimePipe', (): void => {
  let pipe: RemainingTimePipe;

  beforeEach((): void => {
    pipe = new RemainingTimePipe();
  });

  it.each<[number, string]>([
    [120, '2:00'],
    [102, '1:42'],
    [60, '1:00'],
    [59, '0:59'],
    [9, '0:09'],
    [0, '0:00']
  ])('formats %d seconds as %s', (seconds: number, formatted: string): void => {
    expect(pipe.transform(seconds)).toBe(formatted);
  });
});
