import {MatDialog} from '@angular/material/dialog';
import {HoldingGroup} from '../../../store/portfolio/holding-grouping/holding-group.type';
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

export function groupBreakdownDialogData(group: HoldingGroup, portfolioIds: number[]): ReturnsBreakdownDialogData {
  return {
    title: group.name,
    portfolioIds,
    holdings: group.holdings,
  };
}

export function portfolioBreakdownDialogData(portfolioIds: number[]): ReturnsBreakdownDialogData {
  return {
    title: 'Performance Breakdown',
    portfolioIds,
    holdings: [],
  };
}
