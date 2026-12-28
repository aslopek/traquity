import {RegistrationRequestRead, ThirdPartyAppRead} from '../../gen/api/third-party-access';

export type ThirdPartyAccessState = {
  /** The registered apps */
  thirdPartyApps: ThirdPartyAppRead[]
  /** When the registration window closes on its own, as ISO 8601. {@code null} while it is closed. */
  registrationWindowClosesAt: string | null
  /** The registration requests waiting for a decision */
  registrationRequests: RegistrationRequestRead[]
};
