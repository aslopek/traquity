import {AvailableUpdate, UpdateDownloadProgress} from '../../bridge/update-bridge.type';

export type UpdateDownload =
  | {status: 'running', progress: UpdateDownloadProgress}
  | {status: 'ready'};

export type UpdateState = {
  /** The newest release if it is newer than the currently running version. {@code null} if the current version is the latest. */
  availableUpdate: AvailableUpdate | null
  /**
   * The download of the available update: `running` while download, integrity check and unpacking are underway, `ready` once the update
   * is unpacked.
   */
  download: UpdateDownload | null
};
