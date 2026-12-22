import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {MatDialog} from '@angular/material/dialog';
import {portfolioHoldingFactory} from '../../../testing/portfolio-holding.factory';
import {HoldingGroup} from '../../../store/portfolio/holding-grouping/holding-group.type';
import {groupBreakdownDialogData, openReturnsBreakdownDialog, portfolioBreakdownDialogData} from './open-returns-breakdown-dialog';
import {ReturnsBreakdownDialogComponent, ReturnsBreakdownDialogData} from './returns-breakdown-dialog.component';

describe('groupBreakdownDialogData', () => {
  it('builds the dialog data for a group\'s breakdown', () => {
    const apple = portfolioHoldingFactory({securityIds: [1], displayName: 'Apple Inc.'});
    const group: HoldingGroup = {
      name: 'Technology',
      holdings: [apple],
      purchaseValueAbsolute: 1000,
      purchaseValueRelative: 1,
      marketValueAbsolute: 1200,
      marketValueRelative: 1,
    };

    expect(groupBreakdownDialogData(group, [7])).toEqual({
      title: group.name,
      portfolioIds: [7],
      holdings: group.holdings,
    });
  });
});

describe('portfolioBreakdownDialogData', () => {
  it('builds the dialog data for the portfolio selection\'s breakdown, with no holdings to filter by', () => {
    expect(portfolioBreakdownDialogData([7])).toEqual({
      title: 'Performance Breakdown',
      portfolioIds: [7],
      holdings: [],
    });
  });
});

describe('openReturnsBreakdownDialog', () => {
  let openMock: jest.Mock;
  let dialog: MatDialog;
  let data: ReturnsBreakdownDialogData;

  beforeEach(() => {
    openMock = jest.fn();
    dialog = {open: openMock} as unknown as MatDialog;
    data = portfolioBreakdownDialogData([7]);
  });

  it('opens the returns breakdown dialog with the given data', () => {
    openReturnsBreakdownDialog(dialog, data);

    expect(openMock).toHaveBeenCalledWith(ReturnsBreakdownDialogComponent, {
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
