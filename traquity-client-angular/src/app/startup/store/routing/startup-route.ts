import {AuthState, BackendStartFailure} from '../../../../bridge/startup-bridge.type';
import {StartupPhase} from '../startup.store';

/**
 * The single source of truth for 'which URL belongs to which phase', so the mapping is never encoded a second time.
 * `booting` has no URL of its own and yields `null`: it is the shell at `/`.
 */
export function startupRouteFor(phase: StartupPhase): string | null {
  switch (phase) {
    case 'unlock':
      return '/unlock';
    case 'configure':
      return '/configure';
    case 'insecure':
      return '/insecure';
    default:
      return null;
  }
}

/**
 * Returns the phase that follows a failed start. This is `unlock` for a `pending` database whose start failed as `unreachable`. Every other
 * combination leads to `configure`.
 *
 * @param startedFrom the auth state of the database when the start began
 * @param failure the reason the start failed
 * @returns the phase to enter
 */
export function phaseAfterFailedStart(startedFrom: AuthState, failure: BackendStartFailure): StartupPhase {
  return startedFrom === 'pending' && failure === 'unreachable' ? 'unlock' : 'configure';
}
