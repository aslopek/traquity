import {AvailableUpdate} from '../../../bridge/update-bridge.type';
import {UpdateState} from '../update.state';

export function overwriteAvailableUpdate(state: UpdateState, availableUpdate: AvailableUpdate | null): UpdateState {
  return {
    ...state,
    availableUpdate
  };
}
