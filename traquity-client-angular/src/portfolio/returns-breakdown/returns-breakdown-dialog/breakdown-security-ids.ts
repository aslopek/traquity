import {ReturnsBreakdownDialogPosition} from './returns-breakdown-dialog.component';

export function breakdownSecurityIds(portfolioPositions: ReturnsBreakdownDialogPosition[]): number[] | undefined {
  return portfolioPositions.length === 0 ? undefined : portfolioPositions.flatMap(
    (position: ReturnsBreakdownDialogPosition): number[] => position.securityIds);
}
