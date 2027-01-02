import {beforeEach, describe, expect, it} from '@jest/globals';
import {getState, signalState, SignalState} from '@ngrx/signals';
import {map} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {initialState, RegistrationPromptState} from '../registration-prompt.store';
import {enableAcceptPipe} from './enable-accept';

describe('enableAcceptPipe', (): void => {
  let scheduler: TestScheduler;
  let store: SignalState<RegistrationPromptState>;

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });
    store = signalState<RegistrationPromptState>({...initialState});
  });

  it('enables accepting after three seconds', (): void => {
    expect(getState(store).acceptEnabled).toBe(false);

    scheduler.run(({hot, expectObservable}: RunHelpers): void => {
      expectObservable(hot<void>('-a').pipe(
        enableAcceptPipe(store),
        map((): RegistrationPromptState => getState(store))
      )).toBe('- 3s e', {
        e: {
          ...initialState,
          acceptEnabled: true
        } satisfies RegistrationPromptState
      });
    });
  });
});
