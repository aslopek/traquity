import {createFeatureSelector, createSelector, MemoizedSelector} from '@ngrx/store';
import {AvailableUpdate} from '../../bridge/update-bridge.type';
import {AppState, updateSlice} from '../app.state';
import {UpdateState} from './update.state';
import {ActiveUpdateDownload, getActiveUpdateDownloadSelector} from './selectors/get-active-update-download.selector';
import {getAvailableUpdateSelector} from './selectors/get-available-update.selector';
import {isUpdateReadySelector} from './selectors/is-update-ready.selector';

const updateSelector: MemoizedSelector<AppState, UpdateState>
  = createFeatureSelector<UpdateState>(updateSlice);

export const getAvailableUpdate: MemoizedSelector<AppState, AvailableUpdate | null>
  = createSelector(updateSelector, getAvailableUpdateSelector);

export const getActiveUpdateDownload: MemoizedSelector<AppState, ActiveUpdateDownload | null>
  = createSelector(updateSelector, getActiveUpdateDownloadSelector);

export const isUpdateReady: MemoizedSelector<AppState, boolean>
  = createSelector(updateSelector, isUpdateReadySelector);
