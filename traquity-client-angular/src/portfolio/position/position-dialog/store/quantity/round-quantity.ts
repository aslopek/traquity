/**
 * The number of decimal places a quantity is exact to. Past this, a difference is representation error and not a
 * fraction of a share anyone trades.
 */
const QUANTITY_DECIMALS: number = 10;

/**
 * Rounds to the decimal places a quantity is exact to, which clears the error that accumulates when decimal
 * quantities are added or subtracted as `number`s (`0.7 + 0.1` holds `0.7999999999999999` instead of `0.8`). Two quantities that agree
 * to 10 decimals therefore come out of this strictly equal.
 *
 * @param quantity the quantity to round
 * @return `quantity` rounded to 10 decimal places
 */
export function roundQuantity(quantity: number): number {
  const factor: number = 10 ** QUANTITY_DECIMALS;
  return Math.round(quantity * factor) / factor;
}
