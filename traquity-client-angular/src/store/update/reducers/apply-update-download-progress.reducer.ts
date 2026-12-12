import {UpdateDownloadProgress} from '../../../bridge/update-bridge.type';
import {UpdateState} from '../update.state';

export function applyUpdateDownloadProgress(state: UpdateState, progress: UpdateDownloadProgress): UpdateState {
  return state.download?.status !== 'running' ? state : {
    ...state,
    download: {
      status: 'running',
      progress
    }
  };
}
