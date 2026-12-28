import {RegistrationRequestRead} from '../gen/api/third-party-access';

export function registrationRequestReadFactory(overrides?: Partial<RegistrationRequestRead>): RegistrationRequestRead {
  return {
    id: 7,
    name: 'Tax Export',
    verificationCode: 'K7M2 QX4P',
    ...overrides
  };
}
