import {MatDialog} from '@angular/material/dialog';
import {HoldingDialogComponent, HoldingDialogData} from './holding-dialog.component';

export function openHoldingDialog(dialog: MatDialog, data: HoldingDialogData): void {
  dialog.open(HoldingDialogComponent, {
    height: '90%',
    width: '60%',
    minHeight: '15em',
    minWidth: '5em',
    panelClass: 'mat-app-background',
    autoFocus: false,
    disableClose: true,
    data,
  });
}
