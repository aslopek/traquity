import {MatDialog} from '@angular/material/dialog';
import {PositionGroup} from '../../../store/portfolio/position-grouping/position-group.type';
import {ReturnsBreakdownDialogComponent, ReturnsBreakdownDialogData} from './returns-breakdown-dialog.component';

export function openReturnsBreakdownDialog(dialog: MatDialog, data: ReturnsBreakdownDialogData): void {
  dialog.open(ReturnsBreakdownDialogComponent, {
    width: '35%',
    minWidth: '28rem',
    panelClass: 'mat-app-background',
    autoFocus: false,
    disableClose: true,
    data,
  });
}

export function groupBreakdownDialogData(group: PositionGroup, portfolioIds: number[]): ReturnsBreakdownDialogData {
  return {
    title: group.name,
    portfolioIds,
    portfolioPositions: group.positions,
  };
}

export function portfolioBreakdownDialogData(portfolioIds: number[]): ReturnsBreakdownDialogData {
  return {
    title: 'Performance Breakdown',
    portfolioIds,
    portfolioPositions: [],
  };
}
