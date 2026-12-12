const {beforeEach, describe, expect, it, jest} = require('@jest/globals');
const {createUpdateDialogs} = require('./update-dialogs.js');

/** @import {OpenDialogLike, UpdateDialogs} from './update-dialogs.js' */

/** @typedef {{label: string}} TestWindow */

describe('updateDialogs', () => {
  const pickedDirectory = 'D:\\downloads';

  /** @type {TestWindow} */
  let parentWindow;

  /** @type {TestWindow | null} */
  let window;

  /** @type {UpdateDialogs} */
  let subjectUnderTest;

  const showOpenDialog = jest.fn(/** @type {OpenDialogLike<TestWindow>['showOpenDialog']} */
    (() => Promise.resolve({canceled: false, filePaths: [pickedDirectory]})));
  const showItemInFolder = jest.fn(/** @type {(fullPath: string) => void} */ (() => undefined));

  beforeEach(() => {
    jest.clearAllMocks();
    parentWindow = {
      label: 'main'
    };
    window = parentWindow;

    showOpenDialog.mockResolvedValue({
      canceled: false,
      filePaths: [pickedDirectory]
    });

    subjectUnderTest = createUpdateDialogs({
      dialog: {showOpenDialog},
      shell: {showItemInFolder},
      getParentWindow: () => window
    });
  });

  describe('pickDownloadDirectory', () => {
    it('returns the picked directory', async () => {
      await expect(subjectUnderTest.pickDownloadDirectory('1.6.0')).resolves.toBe(pickedDirectory);
    });

    it('opens a directory picker titled with the tag, parented to the main window', async () => {
      await subjectUnderTest.pickDownloadDirectory('1.6.0');

      expect(showOpenDialog.mock.calls).toEqual([[
        {
          label: 'main'
        },
        {
          title: 'Choose a folder to download TraQuity 1.6.0 into',
          properties: ['openDirectory', 'createDirectory']
        }]]);
      expect(showOpenDialog.mock.calls[0]?.[0]).toBe(parentWindow);
    });

    it('returns null when the dialog is cancelled', async () => {
      showOpenDialog.mockResolvedValue({canceled: true, filePaths: []});

      await expect(subjectUnderTest.pickDownloadDirectory('1.6.0')).resolves.toBeNull();
    });

    it('returns null when the dialog yields no path', async () => {
      showOpenDialog.mockResolvedValue({canceled: false, filePaths: []});

      await expect(subjectUnderTest.pickDownloadDirectory('1.6.0')).resolves.toBeNull();
    });

    it('opens no dialog without a main window', async () => {
      window = null;

      await expect(subjectUnderTest.pickDownloadDirectory('1.6.0')).resolves.toBeNull();
      expect(showOpenDialog).not.toHaveBeenCalled();
    });
  });

  describe('showInFolder', () => {
    it('shows the file in the file manager', () => {
      subjectUnderTest.showInFolder('D:\\downloads\\traquity-1.6.0-windows-x64.zip');

      expect(showItemInFolder.mock.calls).toEqual([['D:\\downloads\\traquity-1.6.0-windows-x64.zip']]);
    });
  });
});
