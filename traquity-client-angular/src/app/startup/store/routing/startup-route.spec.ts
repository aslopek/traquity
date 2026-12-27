import {describe, expect, it} from '@jest/globals';
import {phaseAfterFailedStart, startupRouteFor} from './startup-route';

describe('startupRouteFor', (): void => {
  it('returns null for the booting phase', (): void => {
    expect(startupRouteFor('booting')).toBeNull();
  });

  it('returns /unlock for the unlock phase', (): void => {
    expect(startupRouteFor('unlock')).toBe('/unlock');
  });

  it('returns /configure for the configure phase', (): void => {
    expect(startupRouteFor('configure')).toBe('/configure');
  });

  it('returns /insecure for the insecure phase', (): void => {
    expect(startupRouteFor('insecure')).toBe('/insecure');
  });
});

describe('phaseAfterFailedStart', (): void => {
  it('returns unlock for a pending database', (): void => {
    expect(phaseAfterFailedStart('pending', 'unreachable')).toBe('unlock');
  });

  it('returns configure for a pending database whose backend handed over an invalid certificate', (): void => {
    expect(phaseAfterFailedStart('pending', 'invalid-certificate')).toBe('configure');
  });

  it('returns configure for a scrypt database', (): void => {
    expect(phaseAfterFailedStart('scrypt', 'unreachable')).toBe('configure');
  });

  it('returns configure for a passwordless database', (): void => {
    expect(phaseAfterFailedStart('passwordless', 'unreachable')).toBe('configure');
  });
});
