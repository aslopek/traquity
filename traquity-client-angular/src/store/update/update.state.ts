import {AvailableUpdate, UpdateDownloadProgress} from '../../bridge/update-bridge.type';

export type UpdateDownload =
  | {status: 'running', progress: UpdateDownloadProgress}
  | {status: 'completed'};

export type UpdateState = {
  /** The newest release if it is newer than the currently running version. {@code null} if the current version is the latest. */
  availableUpdate: AvailableUpdate | null
  /** The download of the available update: `running` while download and integrity check are underway, `completed` until dismissed. */
  download: UpdateDownload | null
};
