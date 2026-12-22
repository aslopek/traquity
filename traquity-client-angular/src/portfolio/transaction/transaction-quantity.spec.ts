import {describe, expect, it} from '@jest/globals';
import {isValidQuantity, quantityPattern} from './transaction-quantity';

describe('quantityPattern', (): void => {
  it.each([
    '20',
    '0.5',
    '0,5',
    '19.908'
  ] satisfies string[])('matches the quantity %s', (quantity: string): void => {
    expect(quantityPattern.test(quantity)).toBe(true);
  });

  it.each([
    '0',
    '0.0',
    '0,0',
    '-0'
  ] satisfies string[])('does not match the quantity %s of 0', (quantity: string): void => {
    expect(quantityPattern.test(quantity)).toBe(false);
  });

  it.each([
    '-1',
    '-0.5'
  ] satisfies string[])('does not match the negative quantity %s', (quantity: string): void => {
    expect(quantityPattern.test(quantity)).toBe(false);
  });
});

describe('isValidQuantity', (): void => {
  it.each([
    20,
    0.5
  ] satisfies number[])('accepts the quantity %s above 0', (quantity: number): void => {
    expect(isValidQuantity(quantity)).toBe(true);
  });

  it('rejects a quantity of 0', (): void => {
    expect(isValidQuantity(0)).toBe(false);
  });

  it.each([
    -1,
    -0.5
  ] satisfies number[])('rejects the negative quantity %s', (quantity: number): void => {
    expect(isValidQuantity(quantity)).toBe(false);
  });

  it('rejects a missing quantity', (): void => {
    expect(isValidQuantity(undefined)).toBe(false);
  });
});
