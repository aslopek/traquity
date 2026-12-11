import {DownloadProgress} from '../../../common/types/download-progress';
import {ActiveAiDownload} from '../../ai/selectors/get-active-ai-download.selector';

export type ActiveDownload = {
  description: string
  progress: DownloadProgress
};

export function getActiveDownloadSelector(
  aiDownload: Pick<ActiveAiDownload, 'description' | 'progress'> | null
): ActiveDownload | null {
  if (aiDownload == null) {
    return null;
  }
  return {
    description: aiDownload.description,
    progress: aiDownload.progress
  };
}
