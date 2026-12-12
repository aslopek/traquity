import {UpdateState} from '../update.state';

export function failUpdateDownload(state: UpdateState): UpdateState {
  return state.download?.status !== 'running' ? state : {
    ...state,
    download: null
  };
}
