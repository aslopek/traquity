import {SecurityRead} from '../../../gen/api/security';
import {HoldingGroupAttribute, HoldingGroupAttributeId} from './holding-group-attribute.type';
import {HoldingGroupBy} from './holding-group.type';

export const holdingGroupAttributes: readonly HoldingGroupAttribute[] = [
  {
    id: 'sector',
    label: 'Sector',
    fallbackGroupName: 'Others',
    resolve: (securities: readonly SecurityRead[]): string | null | undefined => securities[0]?.sector
  }
];

export function getHoldingGroupAttribute(id: HoldingGroupBy): HoldingGroupAttribute | null {
  return holdingGroupAttributes.find((attribute: HoldingGroupAttribute): boolean => attribute.id === id) ?? null;
}

export const holdingGroupByValues: readonly HoldingGroupBy[] = [
  'none',
  ...holdingGroupAttributes.map((attribute: HoldingGroupAttribute): HoldingGroupAttributeId => attribute.id)
];
