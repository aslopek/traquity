import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {MatDialog} from '@angular/material/dialog';
import {portfolioPositionFactory} from '../../../testing/portfolio-position.factory';
import {PositionGroup} from '../../../store/portfolio/position-grouping/position-group.type';
import {groupBreakdownDialogData, openPerformanceBreakdownDialog, portfolioBreakdownDialogData} from './open-performance-breakdown-dialog';
import {PerformanceBreakdownDialogComponent, PerformanceBreakdownDialogData} from './performance-breakdown-dialog.component';

describe('groupBreakdownDialogData', () => {
  it('builds the dialog data for a group\'s breakdown', () => {
    const apple = portfolioPositionFactory({securityIds: [1], displayName: 'Apple Inc.'});
    const group: PositionGroup = {
      name: 'Technology',
      positions: [apple],
      purchaseValueAbsolute: 1000,
      purchaseValueRelative: 1,
      currentSizeAbsolute: 1200,
      currentSizeRelative: 1,
    };

    expect(groupBreakdownDialogData(group, [7])).toEqual({
      title: group.name,
      portfolioIds: [7],
      portfolioPositions: group.positions,
    });
  });
});

describe('portfolioBreakdownDialogData', () => {
  it('builds the dialog data for the portfolio selection\'s breakdown, with no positions to filter by', () => {
    expect(portfolioBreakdownDialogData([7])).toEqual({
      title: 'Performance Breakdown',
      portfolioIds: [7],
      portfolioPositions: [],
    });
  });
});

describe('openPerformanceBreakdownDialog', () => {
  let openMock: jest.Mock;
  let dialog: MatDialog;
  let data: PerformanceBreakdownDialogData;

  beforeEach(() => {
    openMock = jest.fn();
    dialog = {open: openMock} as unknown as MatDialog;
    data = portfolioBreakdownDialogData([7]);
  });

  it('opens the performance breakdown dialog with the given data', () => {
    openPerformanceBreakdownDialog(dialog, data);

    expect(openMock).toHaveBeenCalledWith(PerformanceBreakdownDialogComponent, {
      width: '35%',
      minWidth: '28rem',
      panelClass: 'mat-app-background',
      autoFocus: false,
      disableClose: true,
      data,
    });
    expect(openMock).toHaveBeenCalledTimes(1);
  });
});
