import {ReturnsBreakdownDialogHolding} from './returns-breakdown-dialog.component';

export function breakdownSecurityIds(holdings: ReturnsBreakdownDialogHolding[]): number[] | undefined {
  return holdings.length === 0 ? undefined : holdings.flatMap(
    (holding: ReturnsBreakdownDialogHolding): number[] => holding.securityIds);
}
