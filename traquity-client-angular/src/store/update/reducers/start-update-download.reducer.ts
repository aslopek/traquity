import {UpdateDownloadProgress} from '../../../bridge/update-bridge.type';
import {UpdateState} from '../update.state';

const initialProgress: UpdateDownloadProgress = {
  phase: 'downloading',
  receivedBytes: 0,
  totalBytes: null,
  bytesPerSecond: 0,
  secondsRemaining: null
} as const;

export function startUpdateDownload(state: UpdateState): UpdateState {
  return state.availableUpdate == null ? state : {
    ...state,
    download: {
      status: 'running',
      progress: initialProgress
    }
  };
}
