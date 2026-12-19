import {UpdateState} from '../update.state';

export function markUpdateReady(state: UpdateState): UpdateState {
  return state.download?.status !== 'running' ? state : {
    ...state,
    download: {
      status: 'ready'
    }
  };
}
