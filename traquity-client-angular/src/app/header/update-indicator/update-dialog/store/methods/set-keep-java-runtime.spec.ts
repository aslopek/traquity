import {beforeEach, describe, expect, it} from '@jest/globals';
import {getState, signalState, SignalState} from '@ngrx/signals';
import {initialState, UpdateDialogState} from '../update-dialog.store';
import {setKeepJavaRuntime} from './set-keep-java-runtime';

describe('setKeepJavaRuntime', (): void => {
  let store: SignalState<UpdateDialogState>;

  beforeEach((): void => {
    store = signalState<UpdateDialogState>({...initialState});
  });

  it('keeps the Java runtime', (): void => {
    setKeepJavaRuntime(store, true);

    expect(getState(store)).toEqual({
      installation: null,
      keepJavaRuntime: true
    });
  });

  it('drops the choice to keep the Java runtime', (): void => {
    store = signalState<UpdateDialogState>({...initialState, keepJavaRuntime: true});

    setKeepJavaRuntime(store, false);

    expect(getState(store)).toEqual({
      installation: null,
      keepJavaRuntime: false
    });
  });
});
