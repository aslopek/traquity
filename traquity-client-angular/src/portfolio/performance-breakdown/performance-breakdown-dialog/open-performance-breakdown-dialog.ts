import {MatDialog} from '@angular/material/dialog';
import {PositionGroup} from '../../../store/portfolio/position-grouping/position-group.type';
import {PerformanceBreakdownDialogComponent, PerformanceBreakdownDialogData} from './performance-breakdown-dialog.component';

export function openPerformanceBreakdownDialog(dialog: MatDialog, data: PerformanceBreakdownDialogData): void {
  dialog.open(PerformanceBreakdownDialogComponent, {
    width: '35%',
    minWidth: '28rem',
    panelClass: 'mat-app-background',
    autoFocus: false,
    disableClose: true,
    data,
  });
}

export function groupBreakdownDialogData(group: PositionGroup, portfolioIds: number[]): PerformanceBreakdownDialogData {
  return {
    title: group.name,
    portfolioIds,
    portfolioPositions: group.positions,
  };
}

export function portfolioBreakdownDialogData(portfolioIds: number[]): PerformanceBreakdownDialogData {
  return {
    title: 'Performance Breakdown',
    portfolioIds,
    portfolioPositions: [],
  };
}
