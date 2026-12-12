import {createActionGroup, emptyProps, props} from '@ngrx/store';
import {AvailableUpdate, UpdateDownloadProgress} from '../../bridge/update-bridge.type';

export type LoadAvailableUpdateDoneActionArgs = {
  availableUpdate: AvailableUpdate | null
};

export type UpdateDownloadProgressActionArgs = {
  progress: UpdateDownloadProgress
};

export type UpdateDownloadFailedActionArgs = {
  message: string
};

export const UpdateActions = createActionGroup({
  source: 'Update',
  events: {
    'Load Available Update Done': props<LoadAvailableUpdateDoneActionArgs>(),
    'Download Update': emptyProps(),
    'Update Download Progress': props<UpdateDownloadProgressActionArgs>(),
    'Update Download Completed': emptyProps(),
    'Update Download Failed': props<UpdateDownloadFailedActionArgs>(),
    'Show Downloaded Update': emptyProps(),
    'Dismiss Downloaded Update': emptyProps()
  }
});
