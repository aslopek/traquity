import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {MatDialogRef} from '@angular/material/dialog';
import {signalState, SignalState} from '@ngrx/signals';
import {Action, Store} from '@ngrx/store';
import {AppState} from '../../../../../../store/app.state';
import {UpdateActions} from '../../../../../../store/update/update.actions';
import {initialState, UpdateDialogState} from '../update-dialog.store';
import {update} from './update';

type Dispatch = (action: Action) => void;
type Close = () => void;

describe('update', (): void => {
  let store: SignalState<UpdateDialogState>;
  let dispatch: jest.Mock<Dispatch>;
  let close: jest.Mock<Close>;
  let globalStore: Pick<Store<AppState>, 'dispatch'>;
  let dialogRef: Pick<MatDialogRef<unknown>, 'close'>;

  beforeEach((): void => {
    store = signalState<UpdateDialogState>({...initialState});
    dispatch = jest.fn<Dispatch>();
    close = jest.fn<Close>();
    globalStore = {dispatch: dispatch as unknown as Pick<Store<AppState>, 'dispatch'>['dispatch']};
    dialogRef = {close};
  });

  it('requests the update without keeping the Java runtime and closes the dialog', (): void => {
    update(store, globalStore, dialogRef);

    expect(dispatch.mock.calls).toEqual([[UpdateActions.downloadUpdate({keepJavaRuntime: false})]]);
    expect(close.mock.calls).toEqual([[]]);
  });

  it('requests the update keeping the Java runtime when the choice was made', (): void => {
    store = signalState<UpdateDialogState>({...initialState, keepJavaRuntime: true});

    update(store, globalStore, dialogRef);

    expect(dispatch.mock.calls).toEqual([[UpdateActions.downloadUpdate({keepJavaRuntime: true})]]);
    expect(close.mock.calls).toEqual([[]]);
  });
});
