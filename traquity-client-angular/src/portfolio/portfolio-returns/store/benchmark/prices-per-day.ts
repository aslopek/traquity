import {RebasedPortfolioValue} from '../computed/rebased-portfolio-value.type';
import {HistoricalSecurityPrice} from '../../../../gen/api/historical-security-price';

/**
 * Prices the day of each portfolio value at the latest price on or before it.
 *
 * @param portfolioValues the days to price, ascending by date
 * @param prices the prices to pick from, ascending by date
 * @returns one price per portfolio value, in the order of `portfolioValues`; `null` if there are no portfolio values or `prices` holds none
 * on or before the first portfolio value's day
 */
export function pricesPerDay(portfolioValues: RebasedPortfolioValue[], prices: HistoricalSecurityPrice[]): number[] | null {
  if (portfolioValues.length === 0 || prices.length === 0 || prices[0].date > portfolioValues[0].date) {
    return null;
  }

  const dayPrices: number[] = [];
  let priceIndex: number = 0;

  for (const portfolioValue of portfolioValues) {
    while (priceIndex + 1 < prices.length && prices[priceIndex + 1].date <= portfolioValue.date) {
      priceIndex++;
    }
    dayPrices.push(prices[priceIndex].price);
  }

  return dayPrices;
}
