import {UpdateState} from '../update.state';

export function dismissDownloadedUpdate(state: UpdateState): UpdateState {
  return state.download?.status !== 'completed' ? state : {
    ...state,
    download: null
  };
}
