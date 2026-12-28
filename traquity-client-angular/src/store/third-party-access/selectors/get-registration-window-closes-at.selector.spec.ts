import {describe, expect, it} from '@jest/globals';
import {initialState} from '../third-party-access.reducer';
import {getRegistrationWindowClosesAtSelector} from './get-registration-window-closes-at.selector';

describe('getRegistrationWindowClosesAtSelector', (): void => {
  it('returns when the registration window closes', (): void => {
    expect(getRegistrationWindowClosesAtSelector({
      ...initialState,
      registrationWindowClosesAt: '2026-12-20T10:02:00Z'
    })).toBe('2026-12-20T10:02:00Z');
  });
});
