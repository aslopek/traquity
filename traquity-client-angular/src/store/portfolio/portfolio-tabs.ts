export const tabIndexHoldings = 0;
export const tabIndexDividends = 1;
export const tabIndexReturns = 2;
export const tabIndexTransactions = 3;

export type PortfolioTab = {
  index: 0
  tab: 'holdings'
} | {
  index: 1
  tab: 'dividends'
} | {
  index: 2
  tab: 'returns'
} | {
  index: 3
  tab: 'transactions'
};
