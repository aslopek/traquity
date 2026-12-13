import {addDays, startOfDay, subYears} from 'date-fns';

export type TrailingTwelveMonths = {
  first: Date
  last: Date
};

/**
 * Determines the trailing twelve months ending on a day: the days after the same day one year earlier, up to and including that day.
 *
 * @param today the last day of the twelve months, its time of day is ignored
 * @returns the first and the last day of the twelve months, both at the start of the day
 */
export function trailingTwelveMonths(today: Date): TrailingTwelveMonths {
  const last: Date = startOfDay(today);
  return {
    first: addDays(subYears(last, 1), 1),
    last
  };
}
