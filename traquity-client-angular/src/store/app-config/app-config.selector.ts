import {
  createFeatureSelector,
  createSelector,
  MemoizedSelector
} from '@ngrx/store';
import {Page} from '../../app/page.type';
import {getActiveAiDownload} from '../ai/ai.selector';
import {getActiveUpdateDownload} from '../update/update.selector';
import {AppConfigState} from './app-config.state';
import {
  appConfigSlice,
  AppState
} from '../app.state';
import {ActiveDownload, getActiveDownloadSelector} from './selectors/get-active-download.selector';
import {isDownloadActiveSelector} from './selectors/is-download-active.selector';

const appConfigSelector: MemoizedSelector<AppState, AppConfigState>
  = createFeatureSelector<AppConfigState>(appConfigSlice);

export const getCurrencyLocale: MemoizedSelector<AppState, string>
  = createSelector(appConfigSelector,
  (state: AppConfigState) => state.locales.currency);

export const getDateFormat: MemoizedSelector<AppState, string>
  = createSelector(appConfigSelector,
  (state: AppConfigState) => state.dateFormat);

export const getDateLocale: MemoizedSelector<AppState, string>
  = createSelector(appConfigSelector,
  (state: AppConfigState) => state.locales.date);

export const getDecimalLocale: MemoizedSelector<AppState, string>
  = createSelector(appConfigSelector,
  (state: AppConfigState) => state.locales.decimal);

export const getOpenPage: MemoizedSelector<AppState, Page>
  = createSelector(appConfigSelector,
  (state: AppConfigState) => state.openPage);

export const getPercentLocale: MemoizedSelector<AppState, string>
  = createSelector(appConfigSelector,
  (state: AppConfigState) => state.locales.percent);

export const isChristmasThemeOn: MemoizedSelector<AppState, boolean>
  = createSelector(appConfigSelector,
  (state: Pick<AppConfigState, 'christmasTheme'>): boolean => state.christmasTheme);

export const hideAbsoluteValues: MemoizedSelector<AppState, boolean>
  = createSelector(appConfigSelector,
  (state: AppConfigState) => state.hideAbsoluteValues);

export const isAppConfigLoaded: MemoizedSelector<AppState, boolean>
  = createSelector(appConfigSelector,
  (state: AppConfigState) => state.loaded);

export const isDevModeActive: MemoizedSelector<AppState, boolean>
  = createSelector(appConfigSelector,
  (state: AppConfigState) => state.devModeActive);

export const isSideMenuOpen: MemoizedSelector<AppState, boolean>
  = createSelector(appConfigSelector,
  (state: AppConfigState) => state.sideMenuOpen);

export const getActiveDownload: MemoizedSelector<AppState, ActiveDownload | null>
  = createSelector(getActiveAiDownload, getActiveUpdateDownload, getActiveDownloadSelector);

export const isDownloadActive: MemoizedSelector<AppState, boolean>
  = createSelector(getActiveDownload, isDownloadActiveSelector);
