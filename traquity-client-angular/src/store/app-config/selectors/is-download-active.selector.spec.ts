import {beforeEach, describe, expect, it} from '@jest/globals';
import {ActiveDownload} from './get-active-download.selector';
import {isDownloadActiveSelector} from './is-download-active.selector';

describe('isDownloadActiveSelector', (): void => {
  let activeDownload: ActiveDownload;

  beforeEach((): void => {
    activeDownload = {
      kind: 'ai',
      description: 'Model A',
      progress: {
        phase: 'downloading',
        receivedBytes: 40,
        totalBytes: 100,
        bytesPerSecond: 10,
        secondsRemaining: 6
      }
    };
  });

  it('is true while a download is running', (): void => {
    expect(isDownloadActiveSelector(activeDownload)).toBe(true);
  });

  it('is false when no download is running', (): void => {
    expect(isDownloadActiveSelector(null)).toBe(false);
  });
});
