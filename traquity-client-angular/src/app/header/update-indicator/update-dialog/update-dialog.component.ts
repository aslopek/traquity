import {Component, inject, Signal} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {MatCheckbox} from '@angular/material/checkbox';
import {MatDialogRef} from '@angular/material/dialog';
import {MatIcon} from '@angular/material/icon';
import {Store} from '@ngrx/store';
import {AvailableUpdate} from '../../../../bridge/update-bridge.type';
import {TitleToolbarComponent} from '../../../../common/components/title-toolbar/title-toolbar.component';
import {TqByteSizePipe} from '../../../../common/pipe/tq-byte-size.pipe';
import {TqDecimalPipe} from '../../../../common/pipe/tq-decimal.pipe';
import {isDownloadActive} from '../../../../store/app-config/app-config.selector';
import {AppState} from '../../../../store/app.state';
import {getAvailableUpdate} from '../../../../store/update/update.selector';
import {ReleaseNotesComponent} from '../release-notes/release-notes.component';
import {PlatformLabelPipe} from './platform-label.pipe';
import {ReadableUpdateDialogStore, updateDialogStore} from './store/update-dialog.store';

@Component({
  selector: 'app-update-dialog',
  imports: [
    MatButton,
    MatCheckbox,
    MatIcon,
    PlatformLabelPipe,
    ReleaseNotesComponent,
    TitleToolbarComponent,
    TqByteSizePipe,
  ],
  providers: [updateDialogStore, TqDecimalPipe, TqByteSizePipe],
  templateUrl: 'update-dialog.component.html',
  styleUrl: 'update-dialog.component.scss',
})
export class UpdateDialogComponent {

  protected readonly store: ReadableUpdateDialogStore = inject(updateDialogStore);
  private readonly globalStore: Store<AppState> = inject(Store);
  private readonly dialogRef: MatDialogRef<UpdateDialogComponent> = inject(MatDialogRef<UpdateDialogComponent>);
  protected readonly availableUpdate: Signal<AvailableUpdate | null> = this.globalStore.selectSignal(getAvailableUpdate);
  protected readonly downloadActive: Signal<boolean> = this.globalStore.selectSignal(isDownloadActive);

  protected close(): void {
    this.dialogRef.close();
  }
}
