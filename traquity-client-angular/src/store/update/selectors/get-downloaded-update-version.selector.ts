import {UpdateState} from '../update.state';

/**
 * The version of the available update once its download completed.
 *
 * @param state the available update and its download
 * @returns the version, `null` unless the download completed
 */
export function getDownloadedUpdateVersionSelector(state: Pick<UpdateState, 'availableUpdate' | 'download'>): string | null {
  if (state.download?.status !== 'completed') {
    return null;
  }
  return state.availableUpdate?.version ?? null;
}
