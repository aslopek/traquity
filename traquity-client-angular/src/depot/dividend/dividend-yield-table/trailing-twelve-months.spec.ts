import {describe, expect, it} from '@jest/globals';
import {trailingTwelveMonths} from './trailing-twelve-months';

describe('trailingTwelveMonths', (): void => {
  it('starts the day after the same day one year earlier and ends on the day itself', (): void => {
    expect(trailingTwelveMonths(new Date(2026, 11, 13))).toEqual({
      first: new Date(2025, 11, 14),
      last: new Date(2026, 11, 13)
    });
  });

  it('ignores the time of day', (): void => {
    expect(trailingTwelveMonths(new Date(2026, 11, 13, 15, 30, 45))).toEqual({
      first: new Date(2025, 11, 14),
      last: new Date(2026, 11, 13)
    });
  });

  it('starts on the first of March for a leap day', (): void => {
    expect(trailingTwelveMonths(new Date(2028, 1, 29))).toEqual({
      first: new Date(2027, 2, 1),
      last: new Date(2028, 1, 29)
    });
  });

  it('starts on the second of January for the first of January', (): void => {
    expect(trailingTwelveMonths(new Date(2027, 0, 1))).toEqual({
      first: new Date(2026, 0, 2),
      last: new Date(2027, 0, 1)
    });
  });
});
