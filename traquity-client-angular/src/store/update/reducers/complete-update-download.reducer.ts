import {UpdateState} from '../update.state';

export function completeUpdateDownload(state: UpdateState): UpdateState {
  return state.download?.status !== 'running' ? state : {
    ...state,
    download: {
      status: 'completed'
    }
  };
}
