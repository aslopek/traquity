import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {MatDialog} from '@angular/material/dialog';
import {openHoldingDialog} from './open-holding-dialog';
import {HoldingDialogComponent, HoldingDialogData} from './holding-dialog.component';

describe('openHoldingDialog', () => {
  let openMock: jest.Mock;
  let dialog: MatDialog;
  let data: HoldingDialogData;

  beforeEach(() => {
    openMock = jest.fn();
    dialog = {open: openMock} as unknown as MatDialog;
    data = {
      portfolioIds: [7],
      securityIds: [1],
      displayName: 'Apple Inc.'
    };
  });

  it('opens the holding dialog with the given data', () => {
    openHoldingDialog(dialog, data);

    expect(openMock).toHaveBeenCalledWith(HoldingDialogComponent, {
      height: '90%',
      width: '60%',
      minHeight: '15em',
      minWidth: '5em',
      panelClass: 'mat-app-background',
      autoFocus: false,
      disableClose: true,
      data,
    });
    expect(openMock).toHaveBeenCalledTimes(1);
  });
});
