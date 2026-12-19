import {describe, expect, it} from '@jest/globals';
import {DownloadPhaseLabelPipe} from './download-phase-label.pipe';

describe('DownloadPhaseLabelPipe', (): void => {
  const pipe: DownloadPhaseLabelPipe = new DownloadPhaseLabelPipe();

  it('labels the verifying phase', (): void => {
    expect(pipe.transform('verifying')).toBe('Verifying…');
  });

  it('labels the unpacking phase', (): void => {
    expect(pipe.transform('unpacking')).toBe('Unpacking…');
  });

  it('labels the installing phase', (): void => {
    expect(pipe.transform('installing')).toBe('Installing…');
  });

  it('has no label for the downloading phase', (): void => {
    expect(pipe.transform('downloading')).toBeUndefined();
  });
});
