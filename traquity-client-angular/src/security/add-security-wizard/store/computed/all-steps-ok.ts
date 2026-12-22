import {ReadableSignalStore} from '../../../../common/types/signal-store.type';
import {AddSecurityWizardState} from '../add-security-wizard.store';
import {detailsStepOk} from './details-step-ok';

export function allStepsOk(signalStore: ReadableSignalStore<AddSecurityWizardState>): boolean {
  return detailsStepOk(signalStore)
    && signalStore.historicalSecurityPriceConfigStepOk()
    && signalStore.dividendAnnouncementConfigStepOk();
}
