import {DownloadProgress} from '../../../common/types/download-progress';
import {ActiveAiDownload} from '../../ai/selectors/get-active-ai-download.selector';
import {ActiveUpdateDownload} from '../../update/selectors/get-active-update-download.selector';

export type ActiveDownload =
  | {kind: 'ai', description: string, progress: DownloadProgress}
  | {kind: 'update', version: string, progress: DownloadProgress};

/**
 * The download that is running, whichever domain runs it. At most one runs at a time; with both set, the AI download is answered.
 *
 * @param aiDownload the running AI model download, or `null`
 * @param updateDownload the running update download, or `null`
 * @returns the running download, or `null` when none runs
 */
export function getActiveDownloadSelector(
  aiDownload: Pick<ActiveAiDownload, 'description' | 'progress'> | null,
  updateDownload: ActiveUpdateDownload | null
): ActiveDownload | null {
  if (aiDownload != null) {
    return {
      kind: 'ai',
      description: aiDownload.description,
      progress: aiDownload.progress
    };
  }
  if (updateDownload != null) {
    return {
      kind: 'update',
      version: updateDownload.version,
      progress: updateDownload.progress
    };
  }
  return null;
}
