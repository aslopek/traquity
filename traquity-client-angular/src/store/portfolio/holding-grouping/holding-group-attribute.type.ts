import {SecurityRead} from '../../../gen/api/security';

export type HoldingGroupAttributeId = 'sector';

export type HoldingGroupAttribute = {
  id: HoldingGroupAttributeId
  label: string
  fallbackGroupName: string
  resolve: (securities: readonly SecurityRead[]) => string | null | undefined
};
