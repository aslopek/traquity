import {AvailableUpdate} from '../../../bridge/update-bridge.type';
import {UpdateState} from '../update.state';

export function getAvailableUpdateSelector(state: Pick<UpdateState, 'availableUpdate'>): AvailableUpdate | null {
  return state.availableUpdate;
}
