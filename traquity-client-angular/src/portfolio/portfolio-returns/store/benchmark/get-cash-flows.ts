import {RebasedPortfolioValue} from '../computed/rebased-portfolio-value.type';

export type CashFlow = {
  date: string
  cashFlow: number
};

export function getCashFlows(portfolioValues: RebasedPortfolioValue[]): CashFlow[] {
  const cashFlows: CashFlow[] = [];
  if (portfolioValues.length === 0) {
    return cashFlows;
  }

  cashFlows.push({
    date: portfolioValues[0].date,
    cashFlow: 0
  });

  let delta: number;
  for (let i = 1; i < portfolioValues.length; i++) {
    delta = portfolioValues[i].investedCapital - portfolioValues[i - 1].investedCapital;
    if (delta > 0) {
      cashFlows.push({
        date: portfolioValues[i].date,
        cashFlow: delta
      });
    }
  }
  return cashFlows;
}