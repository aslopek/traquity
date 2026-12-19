import {UpdateState} from '../update.state';

/**
 * @param state the download of the available update
 * @returns whether the update is unpacked and waits for the installation
 */
export function isUpdateReadySelector(state: Pick<UpdateState, 'download'>): boolean {
  return state.download?.status === 'ready';
}
