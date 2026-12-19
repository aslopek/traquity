import {createReducer, on} from '@ngrx/store';
import {UpdateActions} from './update.actions';
import {UpdateState} from './update.state';
import {applyUpdateDownloadProgress} from './reducers/apply-update-download-progress.reducer';
import {failUpdateDownload} from './reducers/fail-update-download.reducer';
import {markUpdateReady} from './reducers/mark-update-ready.reducer';
import {overwriteAvailableUpdate} from './reducers/overwrite-available-update.reducer';
import {startUpdateDownload} from './reducers/start-update-download.reducer';

export const initialState: UpdateState = {
  availableUpdate: null,
  download: null
} as const;

export const updateReducer = createReducer(
  initialState,

  on(UpdateActions.loadAvailableUpdateDone, (state, {availableUpdate}) => overwriteAvailableUpdate(state, availableUpdate)),
  on(UpdateActions.downloadUpdate, (state) => startUpdateDownload(state)),
  on(UpdateActions.updateDownloadProgress, (state, {progress}) => applyUpdateDownloadProgress(state, progress)),
  on(UpdateActions.updateReady, (state) => markUpdateReady(state)),
  on(UpdateActions.updateDownloadFailed, (state) => failUpdateDownload(state))
);
