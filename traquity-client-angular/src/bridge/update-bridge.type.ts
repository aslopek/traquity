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

/** Mirrors the main process's `UpdateInstallation`. */
export type UpdateInstallation = {
  /** The directory the update replaces. */
  appDirectory: string
  /** Whether a Java runtime TraQuity downloaded exists. */
  javaRuntimeExists: boolean
  /** Whether the disk holding the app directory has room for the update. */
  enoughSpace: boolean
};

export type UpdateDownloadOutcome = {
  status: 'ready' | 'failed' | 'unverified' | 'unpackFailed'
};

export type UpdateDownloadPhase = 'downloading' | 'verifying' | 'unpacking';

export type UpdateDownloadProgress = {
  phase: UpdateDownloadPhase
  receivedBytes: number
  totalBytes: number | null
  bytesPerSecond: number
  secondsRemaining: number | null
};

export type TraQuityUpdateBridge = {
  getAvailableUpdate: () => Promise<AvailableUpdate | null>
  getUpdateInstallation: () => Promise<UpdateInstallation | null>
  downloadUpdate: (keepJavaRuntime: boolean) => Promise<UpdateDownloadOutcome>
  restartToUpdate: () => void
  onUpdateDownloadProgress: (listener: (progress: UpdateDownloadProgress) => void) => () => void
};
