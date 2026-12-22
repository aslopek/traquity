import {PerformanceBreakdownDialogPosition} from './performance-breakdown-dialog.component';

export function breakdownSecurityIds(portfolioPositions: PerformanceBreakdownDialogPosition[]): number[] | undefined {
  return portfolioPositions.length === 0 ? undefined : portfolioPositions.flatMap(
    (position: PerformanceBreakdownDialogPosition): number[] => position.securityIds);
}
