/**
 * The native dialogs of the update download: the folder picker for where the archive lands, and the file manager showing the downloaded
 * archive. No picker opens without a parent window to attach to and return a selection to.
 */

/**
 * Electron's `dialog`, narrowed to the one call made here.
 *
 * @template TWindow
 * @typedef {Object} OpenDialogLike
 * @property {(window: TWindow, options: import('electron').OpenDialogOptions) =>
 *   Promise<import('electron').OpenDialogReturnValue>} showOpenDialog
 */

/**
 * @typedef {Object} UpdateDialogs
 * @property {(tag: string) => Promise<string | null>} pickDownloadDirectory the picked folder, `null` if none was picked
 * @property {(filePath: string) => void} showInFolder opens the file manager on the file's folder, with the file selected
 */

/**
 * @template TWindow
 * @typedef {Object} UpdateDialogsOptions
 * @property {OpenDialogLike<TWindow>} dialog
 * @property {Pick<import('electron').Shell, 'showItemInFolder'>} shell
 * @property {() => TWindow | null} getParentWindow
 */

/**
 * @template TWindow
 * @param {UpdateDialogsOptions<TWindow>} options
 * @returns {UpdateDialogs}
 */
function createUpdateDialogs(options) {
  const {dialog, shell, getParentWindow} = options;

  /**
   * @param {string} tag
   * @returns {Promise<string | null>}
   */
  async function pickDownloadDirectory(tag) {
    const parentWindow = getParentWindow();
    if (parentWindow == null) {
      return null;
    }

    const {canceled, filePaths} = await dialog.showOpenDialog(parentWindow, {
      title: `Choose a folder to download TraQuity ${tag} into`,
      properties: ['openDirectory', 'createDirectory']
    });
    const filePath = filePaths[0];
    return canceled || filePath == null ? null : filePath;
  }

  /**
   * @param {string} filePath
   * @returns {void}
   */
  function showInFolder(filePath) {
    shell.showItemInFolder(filePath);
  }

  return {pickDownloadDirectory, showInFolder};
}

module.exports = {createUpdateDialogs};
