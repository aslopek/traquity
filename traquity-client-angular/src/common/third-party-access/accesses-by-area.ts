import {Access, Area} from '../../gen/api/third-party-access';

const read: Access = Access.READ;
const readWrite: Access = Access.READ_WRITE;

/**
 * The accesses each area offers. The areas are in the order they are displayed in.
 */
export const accessesByArea: Readonly<Record<Area, readonly Access[]>> = {
  [Area.SECURITIES]: [read, readWrite],
  [Area.HISTORICAL_SECURITY_PRICES]: [read, readWrite],
  [Area.DIVIDEND_ANNOUNCEMENTS]: [read, readWrite],
  [Area.PORTFOLIOS]: [read, readWrite],
  [Area.TRANSACTIONS]: [read, readWrite],
  [Area.HOLDINGS]: [read],
  [Area.DIVIDENDS]: [read],
  [Area.RETURNS]: [read],
  [Area.CURRENCIES]: [read],
  [Area.OWN_SETTINGS]: [readWrite]
} as const;

/** All areas in the order they are displayed in */
export const areas: readonly Area[] = Object.keys(accessesByArea) as Area[];
