export type DownloadPhase = 'downloading' | 'verifying' | 'unpacking' | 'installing';

export type DownloadProgress = {
  phase: DownloadPhase
  receivedBytes: number
  totalBytes: number | null
  bytesPerSecond: number
  secondsRemaining: number | null
};
