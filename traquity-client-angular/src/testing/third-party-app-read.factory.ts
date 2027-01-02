import {ThirdPartyAppRead} from '../gen/api/third-party-access';

export function thirdPartyAppReadFactory(overrides?: Partial<ThirdPartyAppRead>): ThirdPartyAppRead {
  return {
    id: 1,
    name: 'Tax Export',
    registrationDate: '2026-12-01',
    permissions: [],
    ...overrides
  };
}
