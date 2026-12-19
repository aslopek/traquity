import {createActionGroup, emptyProps, props} from '@ngrx/store';
import {AvailableUpdate, UpdateDownloadProgress} from '../../bridge/update-bridge.type';

export type LoadAvailableUpdateDoneActionArgs = {
  availableUpdate: AvailableUpdate | null
};

export type UpdateDownloadProgressActionArgs = {
  progress: UpdateDownloadProgress
};

export type DownloadUpdateActionArgs = {
  keepJavaRuntime: boolean
};

export type UpdateDownloadFailedActionArgs = {
  message: string
};

export const UpdateActions = createActionGroup({
  source: 'Update',
  events: {
    'Load Available Update Done': props<LoadAvailableUpdateDoneActionArgs>(),
    'Download Update': props<DownloadUpdateActionArgs>(),
    'Update Download Progress': props<UpdateDownloadProgressActionArgs>(),
    'Update Ready': emptyProps(),
    'Update Download Failed': props<UpdateDownloadFailedActionArgs>(),
    'Restart To Update': emptyProps()
  }
});
