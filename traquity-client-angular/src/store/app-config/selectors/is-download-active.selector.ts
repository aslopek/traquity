import {ActiveDownload} from './get-active-download.selector';

export function isDownloadActiveSelector(activeDownload: ActiveDownload | null): boolean {
  return activeDownload != null;
}
