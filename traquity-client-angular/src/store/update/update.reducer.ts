import {createReducer, on} from '@ngrx/store';
import {UpdateActions} from './update.actions';
import {UpdateState} from './update.state';
import {applyUpdateDownloadProgress} from './reducers/apply-update-download-progress.reducer';
import {completeUpdateDownload} from './reducers/complete-update-download.reducer';
import {dismissDownloadedUpdate} from './reducers/dismiss-downloaded-update.reducer';
import {failUpdateDownload} from './reducers/fail-update-download.reducer';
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
  on(UpdateActions.updateDownloadCompleted, (state) => completeUpdateDownload(state)),
  on(UpdateActions.updateDownloadFailed, (state) => failUpdateDownload(state)),
  on(UpdateActions.showDownloadedUpdate, UpdateActions.dismissDownloadedUpdate, (state) => dismissDownloadedUpdate(state))
);
