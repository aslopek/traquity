import {AvailableUpdate, UpdateDownloadProgress} from '../../../bridge/update-bridge.type';
import {UpdateDownload, UpdateState} from '../update.state';

export type ActiveUpdateDownload = {
  version: string
  progress: UpdateDownloadProgress
};

/**
 * @param state the available update and its download
 * @returns the version and progress of the running download, `null` while none runs
 */
export function getActiveUpdateDownloadSelector(state: Pick<UpdateState, 'availableUpdate' | 'download'>): ActiveUpdateDownload | null {
  const availableUpdate: AvailableUpdate | null = state.availableUpdate;
  const download: UpdateDownload | null = state.download;
  if (availableUpdate == null || download?.status !== 'running') {
    return null;
  }
  return {
    version: availableUpdate.version,
    progress: download.progress
  };
}
