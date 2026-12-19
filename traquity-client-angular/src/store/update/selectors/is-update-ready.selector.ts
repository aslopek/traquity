import {UpdateState} from '../update.state';

export function isUpdateReadySelector(state: Pick<UpdateState, 'download'>): boolean {
  return state.download?.status === 'ready';
}
