/** Mirrors the main process's `AvailableUpdate`. */
export type AvailableUpdate = {
  version: string
  /** The release notes as Markdown. */
  notes: string
  /** The size of the archive for the running platform, `null` if the release has none. */
  archiveSizeBytes: number | null
  /** The running platform, as Node names it. */
  platform: string
  /** The running architecture, as Node names it. */
  arch: string
};

export type UpdateFolderOutcome =
  | { status: 'picked' | 'cancelled' }
  | { status: 'insufficientSpace', folder: string };

export type UpdateDownloadOutcome = {
  status: 'completed' | 'failed' | 'unverified'
};

export type UpdateDownloadPhase = 'downloading' | 'verifying';

export type UpdateDownloadProgress = {
  phase: UpdateDownloadPhase
  receivedBytes: number
  totalBytes: number | null
  bytesPerSecond: number
  secondsRemaining: number | null
};

export type TraQuityUpdateBridge = {
  getAvailableUpdate: () => Promise<AvailableUpdate | null>
  pickDownloadFolder: () => Promise<UpdateFolderOutcome>
  downloadUpdate: () => Promise<UpdateDownloadOutcome>
  showDownloadInFolder: () => Promise<void>
  onUpdateDownloadProgress: (listener: (progress: UpdateDownloadProgress) => void) => () => void
};
