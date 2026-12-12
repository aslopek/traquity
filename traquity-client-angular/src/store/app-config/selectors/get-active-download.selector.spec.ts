import {beforeEach, describe, expect, it} from '@jest/globals';
import {ActiveAiDownload} from '../../ai/selectors/get-active-ai-download.selector';
import {ActiveUpdateDownload} from '../../update/selectors/get-active-update-download.selector';
import {ActiveDownload, getActiveDownloadSelector} from './get-active-download.selector';

describe('getActiveDownloadSelector', (): void => {
  let aiDownload: Pick<ActiveAiDownload, 'description' | 'progress'>;
  let updateDownload: ActiveUpdateDownload;

  beforeEach((): void => {
    aiDownload = {
      description: 'Model A',
      progress: {
        phase: 'downloading',
        receivedBytes: 40,
        totalBytes: 100,
        bytesPerSecond: 10,
        secondsRemaining: 6
      }
    };
    updateDownload = {
      version: '1.6.0',
      progress: {
        phase: 'verifying',
        receivedBytes: 0,
        totalBytes: null,
        bytesPerSecond: 0,
        secondsRemaining: null
      }
    };
  });

  it('returns null when no download is running', (): void => {
    expect(getActiveDownloadSelector(null, null)).toBeNull();
  });

  it('returns the running AI download', (): void => {
    expect(getActiveDownloadSelector(aiDownload, null)).toEqual({
      kind: 'ai',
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

  it('returns the running update download', (): void => {
    expect(getActiveDownloadSelector(null, updateDownload)).toEqual({
      kind: 'update',
      version: '1.6.0',
      progress: {
        phase: 'verifying',
        receivedBytes: 0,
        totalBytes: null,
        bytesPerSecond: 0,
        secondsRemaining: null
      }
    } satisfies ActiveDownload);
  });

  it('returns the AI download when both run', (): void => {
    expect(getActiveDownloadSelector(aiDownload, updateDownload)).toEqual({
      kind: 'ai',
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
