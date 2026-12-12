import {Component, inject, Signal} from '@angular/core';
import {MatButton, MatIconButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {MatTooltip} from '@angular/material/tooltip';
import {Store} from '@ngrx/store';
import {AppState} from '../../../../store/app.state';
import {UpdateActions} from '../../../../store/update/update.actions';
import {getDownloadedUpdateVersion} from '../../../../store/update/update.selector';

@Component({
  selector: 'app-downloaded-update-notice',
  imports: [
    MatButton,
    MatIcon,
    MatIconButton,
    MatTooltip,
  ],
  templateUrl: 'downloaded-update-notice.component.html',
  styleUrl: 'downloaded-update-notice.component.scss',
})
export class DownloadedUpdateNoticeComponent {

  private readonly store: Store<AppState> = inject(Store);
  protected readonly downloadedVersion: Signal<string | null> = this.store.selectSignal(getDownloadedUpdateVersion);

  protected showInFolder(): void {
    this.store.dispatch(UpdateActions.showDownloadedUpdate());
  }

  protected dismiss(): void {
    this.store.dispatch(UpdateActions.dismissDownloadedUpdate());
  }
}
