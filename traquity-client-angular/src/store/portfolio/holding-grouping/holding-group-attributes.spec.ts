import {beforeEach, describe, expect, it} from '@jest/globals';
import {getHoldingGroupAttribute, holdingGroupAttributes, holdingGroupByValues} from './holding-group-attributes';
import {HoldingGroupAttribute} from './holding-group-attribute.type';
import {SecurityRead} from '../../../gen/api/security';
import {securityReadFactory} from '../../../testing/security-read.factory';

describe('holdingGroupAttributes', (): void => {
  describe('sector attribute', (): void => {
    let sector: HoldingGroupAttribute;

    beforeEach((): void => {
      sector = holdingGroupAttributes.find((attribute: HoldingGroupAttribute): boolean => attribute.id === 'sector')!;
    });

    it('returns the first security\'s sector for a holding with several securities', (): void => {
      const securities: SecurityRead[] = [
        securityReadFactory({id: 1, sector: 'Technology'}),
        securityReadFactory({id: 2, sector: 'Health Care'})
      ];
      expect(sector.resolve(securities)).toBe('Technology');
    });

    it('returns undefined for an empty array', (): void => {
      expect(sector.resolve([])).toBeUndefined();
    });
  });
});

describe('getHoldingGroupAttribute', (): void => {
  it('returns the attribute for a known id', (): void => {
    const result: HoldingGroupAttribute | null = getHoldingGroupAttribute('sector');
    expect(result).toBe(holdingGroupAttributes[0]);
  });

  it('returns null for an unknown id', (): void => {
    // @ts-expect-error testing an id outside the known union
    const result: HoldingGroupAttribute | null = getHoldingGroupAttribute('unknown');
    expect(result).toBeNull();
  });
});

describe('holdingGroupByValues', (): void => {
  it('starts with none followed by every attribute id', (): void => {
    expect(holdingGroupByValues).toEqual(['none', 'sector']);
  });
});
