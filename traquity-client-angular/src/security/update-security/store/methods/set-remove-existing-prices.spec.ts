import {describe, expect, it} from '@jest/globals';
import {getState, signalState, SignalState} from '@ngrx/signals';
import {initialState, UpdateSecurityState} from '../update-security.store';
import {setRemoveExistingPrices} from './set-remove-existing-prices';

describe('setRemoveExistingPrices', (): void => {
  it('turns removing the existing prices on', (): void => {
    const store: SignalState<UpdateSecurityState> = signalState<UpdateSecurityState>({
      ...initialState,
      removeExistingPrices: false
    });
    setRemoveExistingPrices(store, true);

    expect(getState(store).removeExistingPrices).toBe(true)
  });

  it('turns removing the existing prices off', (): void => {
    const store: SignalState<UpdateSecurityState> = signalState<UpdateSecurityState>({
      ...initialState,
      removeExistingPrices: true
    });

    setRemoveExistingPrices(store, false);

    expect(getState(store).removeExistingPrices).toBe(false);
  });
});
