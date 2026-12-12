import {inject, Injectable} from '@angular/core';
import {Actions, createEffect} from '@ngrx/effects';
import {Store} from '@ngrx/store';
import {UpdateBridgeService} from '../../bridge/update-bridge.service';
import {AppState} from '../app.state';
import {downloadUpdate, DownloadUpdateEffectArgs} from './effects/download-update.effect';
import {loadAvailableUpdate, LoadAvailableUpdateEffectArgs} from './effects/load-available-update.effect';
import {showDownloadedUpdate, ShowDownloadedUpdateEffectArgs} from './effects/show-downloaded-update.effect';
import {trackUpdateDownloadProgress, TrackUpdateDownloadProgressEffectArgs} from './effects/track-update-download-progress.effect';

@Injectable()
export class UpdateEffects {

  private readonly actions$: Actions = inject(Actions);
  private readonly store: Store<AppState> = inject(Store);
  private readonly updateBridgeService: UpdateBridgeService = inject(UpdateBridgeService);

  readonly loadAvailableUpdate = createEffect(() => loadAvailableUpdate({
    actions$: this.actions$,
    updateBridgeService: this.updateBridgeService
  } satisfies LoadAvailableUpdateEffectArgs));

  readonly downloadUpdate = createEffect(() => downloadUpdate({
    actions$: this.actions$,
    store: this.store,
    updateBridgeService: this.updateBridgeService
  } satisfies DownloadUpdateEffectArgs));

  readonly trackUpdateDownloadProgress = createEffect(() => trackUpdateDownloadProgress({
    actions$: this.actions$,
    updateBridgeService: this.updateBridgeService
  } satisfies TrackUpdateDownloadProgressEffectArgs));

  readonly showDownloadedUpdate = createEffect(() => showDownloadedUpdate({
    actions$: this.actions$,
    updateBridgeService: this.updateBridgeService
  } satisfies ShowDownloadedUpdateEffectArgs), {dispatch: false});
}
