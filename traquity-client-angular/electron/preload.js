const {contextBridge, ipcRenderer, webUtils} = require('electron');

/** @import {BackendStartOutcome} from './backend/backend-process.js' */
/** @import {ConfigurationChanges} from './config/configuration-writer.js' */
/** @import {JavaDownloadProgress} from './java/corretto-download.js' */
/** @import {JavaVerification} from './java/java-version.js' */
/** @import {AppliedConfiguration, ConfigureState, JavaDownloadOutcome, JavaPickResult} from './ipc/startup-bridge.js' */
/** @import {PickedDatabase} from './window/database-dialogs.js' */
/** @import {StartupState} from './window/startup-mode.js' */

// Channel names are literals here on purpose: a sandboxed preload's `require` is a limited polyfill that resolves
// `electron` and a handful of Node built-ins only - it cannot require a module of this app, so `ipc/` cannot be
// shared with it. The eleven request/response channels below plus the two one-way channels and
// `java:downloadProgress` are duplicated against `ipc/startup-bridge.js`:
//   - `startup:getState`
//   - `backend:start`
//   - `auth:verify`
//   - `configure:getState`
//   - `database:pickExisting`
//   - `database:pickNew`
//   - `auth:forget`
//   - `config:apply`
//   - `java:verify`
//   - `java:pick`
//   - `java:download`
//   - `java:downloadProgress` (push, main -> renderer)
//   - `app:restartAndConfigure` (one-way)
//   - `app:quit` (one-way)
// The manual checklist (`electron/LLM.md`) is what keeps the two copies in step.
contextBridge.exposeInMainWorld('traquity', {
  /** @returns {Promise<StartupState>} */
  getStartupState: () => ipcRenderer.invoke('startup:getState'),

  /**
   * @param {string | undefined} [password]
   * @returns {Promise<BackendStartOutcome>}
   */
  startBackend: (password) => ipcRenderer.invoke('backend:start', password),

  /**
   * @param {string} password
   * @returns {Promise<boolean>}
   */
  verifyPassword: (password) => ipcRenderer.invoke('auth:verify', password),

  /** @returns {Promise<ConfigureState>} */
  getConfigureState: () => ipcRenderer.invoke('configure:getState'),

  /**
   * @param {string | null} currentSelection
   * @returns {Promise<string | null>}
   */
  pickExistingDatabase: (currentSelection) => ipcRenderer.invoke('database:pickExisting', currentSelection),

  /**
   * @param {string | null} currentSelection
   * @returns {Promise<PickedDatabase | null>}
   */
  pickNewDatabase: (currentSelection) => ipcRenderer.invoke('database:pickNew', currentSelection),

  /**
   * @param {string} databasePath
   * @returns {Promise<void>}
   */
  forgetPassword: (databasePath) => ipcRenderer.invoke('auth:forget', databasePath),

  /**
   * @param {ConfigurationChanges} changes
   * @returns {Promise<AppliedConfiguration>}
   */
  applyConfiguration: (changes) => ipcRenderer.invoke('config:apply', changes),

  /**
   * @param {string | null} setting
   * @returns {Promise<JavaVerification>}
   */
  verifyJava: (setting) => ipcRenderer.invoke('java:verify', setting),

  /**
   * @param {string | null} currentSetting
   * @returns {Promise<JavaPickResult | null>}
   */
  pickJava: (currentSetting) => ipcRenderer.invoke('java:pick', currentSetting),

  /** @returns {Promise<JavaDownloadOutcome>} */
  downloadJava: () => ipcRenderer.invoke('java:download'),

  /**
   * @param {(progress: JavaDownloadProgress) => void} listener
   * @returns {() => void} unsubscribes the listener
   */
  onJavaDownloadProgress: (listener) => {
    /** @param {unknown} _event @param {JavaDownloadProgress} progress */
    const wrapped = (_event, progress) => listener(progress);
    ipcRenderer.on('java:downloadProgress', wrapped);
    return () => ipcRenderer.removeListener('java:downloadProgress', wrapped);
  },

  /** @returns {void} */
  restartAndConfigure: () => ipcRenderer.send('app:restartAndConfigure'),

  /** @returns {void} */
  quit: () => ipcRenderer.send('app:quit')
});

/** @import {AiActivateOutcome, AiRemoveOutcome} from './ai/ai-registry.js' */
/** @import {AiDownloadProgress} from './ai/model-download.js' */
/** @import {AiDownloadOutcome, AiGetStateResult} from './ipc/ai-bridge.js' */
/** @import {TransactionExtractionOutcome} from './ai/transaction-extraction/transaction-extractor.js' */

// The six request/response channels below plus `ai:downloadProgress` are duplicated against `ipc/ai-bridge.js`:
//   - `ai:getState`
//   - `ai:confirm`
//   - `ai:download`
//   - `ai:extractTransaction`
//   - `ai:remove`
//   - `ai:activate`
//   - `ai:downloadProgress` (push, main -> renderer)
// The manual checklist (`electron/LLM.md`) is what keeps the two copies in step.
contextBridge.exposeInMainWorld('traquityAi', {
  /** @returns {Promise<AiGetStateResult>} */
  getAiState: () => ipcRenderer.invoke('ai:getState'),

  /** @returns {Promise<void>} */
  confirmAiNotice: () => ipcRenderer.invoke('ai:confirm'),

  /**
   * @param {string} key
   * @returns {Promise<AiDownloadOutcome>}
   */
  downloadModel: (key) => ipcRenderer.invoke('ai:download', key),

  /**
   * @param {{document: string, currency: string, modelKey: string}} request
   * @returns {Promise<TransactionExtractionOutcome>}
   */
  extractTransaction: (request) => ipcRenderer.invoke('ai:extractTransaction', request),

  /**
   * @param {string} key
   * @returns {Promise<AiRemoveOutcome>}
   */
  removeModel: (key) => ipcRenderer.invoke('ai:remove', key),

  /**
   * @param {string} key
   * @returns {Promise<AiActivateOutcome>}
   */
  activateModel: (key) => ipcRenderer.invoke('ai:activate', key),

  /**
   * @param {(progress: AiDownloadProgress) => void} listener
   * @returns {() => void} unsubscribes the listener
   */
  onAiDownloadProgress: (listener) => {
    /** @param {unknown} _event @param {AiDownloadProgress} progress */
    const wrapped = (_event, progress) => listener(progress);
    ipcRenderer.on('ai:downloadProgress', wrapped);
    return () => ipcRenderer.removeListener('ai:downloadProgress', wrapped);
  }
});

/** @import {UpdateDownloadProgress} from './update/update-download.js' */
/** @import {AvailableUpdate, UpdateDownloadOutcome} from './ipc/update-bridge.js' */
/** @import {UpdateInstallation} from './update/installation.js' */

// The channels below plus `update:downloadProgress` are duplicated against `ipc/update-bridge.js`:
//   - `update:getAvailable`
//   - `update:getInstallation`
//   - `update:download`
//   - `update:restart` (one-way)
//   - `update:downloadProgress` (push, main -> renderer)
// The manual checklist (`electron/LLM.md`) is what keeps the two copies in step.
contextBridge.exposeInMainWorld('traquityUpdate', {
  /** @returns {Promise<AvailableUpdate | null>} */
  getAvailableUpdate: () => ipcRenderer.invoke('update:getAvailable'),

  /** @returns {Promise<UpdateInstallation | null>} */
  getUpdateInstallation: () => ipcRenderer.invoke('update:getInstallation'),

  /**
   * @param {boolean} keepJavaRuntime
   * @returns {Promise<UpdateDownloadOutcome>}
   */
  downloadUpdate: (keepJavaRuntime) => ipcRenderer.invoke('update:download', keepJavaRuntime),

  /** @returns {void} */
  restartToUpdate: () => ipcRenderer.send('update:restart'),

  /**
   * @param {(progress: UpdateDownloadProgress) => void} listener
   * @returns {() => void} unsubscribes the listener
   */
  onUpdateDownloadProgress: (listener) => {
    /** @param {unknown} _event @param {UpdateDownloadProgress} progress */
    const wrapped = (_event, progress) => listener(progress);
    ipcRenderer.on('update:downloadProgress', wrapped);
    return () => ipcRenderer.removeListener('update:downloadProgress', wrapped);
  }
});

// `traquityFiles` registers no IPC channel: `webUtils.getPathForFile` is answered inside the preload itself, so
// there is no channel-name literal here that `ipc/` has to be kept in step with.
contextBridge.exposeInMainWorld('traquityFiles', {
  /**
   * @param {File} file
   * @returns {string} the file's fully qualified path, or an empty string for a file no path backs
   */
  pathForFile: (file) => webUtils.getPathForFile(file)
});
