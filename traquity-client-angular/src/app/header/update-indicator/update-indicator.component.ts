import {Component, inject, Signal} from '@angular/core';
import {MatIconButton} from '@angular/material/button';
import {MatDialog} from '@angular/material/dialog';
import {MatIcon} from '@angular/material/icon';
import {MatTooltip} from '@angular/material/tooltip';
import {Store} from '@ngrx/store';
import {AvailableUpdate} from '../../../bridge/update-bridge.type';
import {isDownloadActive} from '../../../store/app-config/app-config.selector';
import {AppState} from '../../../store/app.state';
import {getAvailableUpdate, isUpdateReady} from '../../../store/update/update.selector';
import {UpdateDialogComponent} from './update-dialog/update-dialog.component';

@Component({
  selector: 'app-update-indicator',
  imports: [
    MatIconButton,
    MatIcon,
    MatTooltip,
  ],
  templateUrl: 'update-indicator.component.html',
  styleUrl: 'update-indicator.component.scss',
})
export class UpdateIndicatorComponent {

  private readonly store: Store<AppState> = inject(Store);
  private readonly dialog: MatDialog = inject(MatDialog);
  protected readonly availableUpdate: Signal<AvailableUpdate | null> = this.store.selectSignal(getAvailableUpdate);
  protected readonly updateReady: Signal<boolean> = this.store.selectSignal(isUpdateReady);
  protected readonly downloadActive: Signal<boolean> = this.store.selectSignal(isDownloadActive);

  protected openDialog(): void {
    this.dialog.open(UpdateDialogComponent, {
      width: '50%',
      minWidth: '30em',
      maxHeight: '85vh',
      panelClass: 'mat-app-background',
      autoFocus: false,
      disableClose: true,
    });
  }
}
