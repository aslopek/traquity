import {Component, inject, Signal} from '@angular/core';
import {Store} from '@ngrx/store';
import {DownloadProgressComponent} from '../../../common/components/download-progress/download-progress.component';
import {DownloadPhaseLabelPipe} from '../../../common/pipe/download-phase-label.pipe';
import {getActiveDownload} from '../../../store/app-config/app-config.selector';
import {ActiveDownload} from '../../../store/app-config/selectors/get-active-download.selector';

@Component({
  selector: 'app-download-indicator',
  imports: [
    DownloadPhaseLabelPipe,
    DownloadProgressComponent,
  ],
  templateUrl: 'download-indicator.component.html',
  styleUrl: 'download-indicator.component.scss',
})
export class DownloadIndicatorComponent {

  protected readonly activeDownload: Signal<ActiveDownload | null> = inject(Store).selectSignal(getActiveDownload);
}
