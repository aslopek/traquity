import {Component, inject, Signal} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {MatIcon} from '@angular/material/icon';
import {Store} from '@ngrx/store';
import {ReadableStartupStore, StartupStore} from '../../app/startup/store/startup.store';
import {AccessDisplayNamePipe} from '../../common/pipe/access-display-name.pipe';
import {AreaDisplayNamePipe} from '../../common/pipe/area-display-name.pipe';
import {TqDatePipe} from '../../common/pipe/tq-date.pipe';
import {ThirdPartyAppRead} from '../../gen/api/third-party-access';
import {AppState} from '../../store/app.state';
import {ThirdPartyAccessActions} from '../../store/third-party-access/third-party-access.actions';
import {getThirdPartyApps} from '../../store/third-party-access/third-party-access.selector';
import {CertificateFingerprintPipe} from './certificate-fingerprint.pipe';
import {RemainingTimePipe} from './remaining-time.pipe';
import {ReadableThirdPartyAppsStore, thirdPartyAppsStore} from './store/third-party-apps.store';

@Component({
  selector: 'app-third-party-apps',
  imports: [
    AccessDisplayNamePipe,
    AreaDisplayNamePipe,
    CertificateFingerprintPipe,
    MatButton,
    MatIcon,
    RemainingTimePipe,
    TqDatePipe,
  ],
  providers: [thirdPartyAppsStore],
  templateUrl: 'third-party-apps.component.html',
  styleUrl: 'third-party-apps.component.scss',
})
export class ThirdPartyAppsComponent {

  private readonly globalStore: Store<AppState> = inject(Store);
  private readonly startupStore: ReadableStartupStore = inject(StartupStore);
  protected readonly store: ReadableThirdPartyAppsStore = inject(thirdPartyAppsStore);
  protected readonly certificateFingerprint: Signal<string | null> = this.startupStore.certificateFingerprint;
  protected readonly thirdPartyApps: Signal<ThirdPartyAppRead[]> = this.globalStore.selectSignal(getThirdPartyApps);

  protected openRegistrationWindow(): void {
    this.globalStore.dispatch(ThirdPartyAccessActions.openRegistrationWindow());
  }

  protected closeRegistrationWindow(): void {
    this.globalStore.dispatch(ThirdPartyAccessActions.closeRegistrationWindow());
  }
}
