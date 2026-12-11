import {beforeEach, describe, expect, it} from '@jest/globals';
import {ActiveDownload, getActiveDownloadSelector} from './get-active-download.selector';

describe('getActiveDownloadSelector', (): void => {

  it('returns null when no download is running', (): void => {
    expect(getActiveDownloadSelector(null)).toBeNull();
  });

  describe('with a download running', (): void => {
    let activeDownload: ActiveDownload;

    beforeEach((): void => {
      activeDownload = {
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

    it('returns its description and progress', (): void => {
      expect(getActiveDownloadSelector(activeDownload)).toEqual({
        description: 'Model A',
        progress: {
          phase: 'downloading',
          receivedBytes: 40,
          totalBytes: 100,
          bytesPerSecond: 10,
          secondsRemaining: 6
        }
      } satisfies ActiveDownload);
    });
  });
});
