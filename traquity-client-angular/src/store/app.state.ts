import {AiState} from './ai/ai.state';
import {AppConfigState} from './app-config/app-config.state';
import {DividendAnnouncementState} from './dividend-announcement/dividend-announcement.state';
import {NotificationState} from './notification/notification.state';
import {SecurityState} from './security/security.state';
import {PortfolioState} from './portfolio/portfolio.state';
import {ThirdPartyAccessState} from './third-party-access/third-party-access.state';
import {UpdateState} from './update/update.state';

export const aiSlice = 'ai';
export const appConfigSlice = 'app-config';
export const portfolioSlice = 'portfolio';
export const dividendAnnouncementSlice = 'dividend-announcement';
export const notificationSlice = 'notification';
export const securitySlice = 'security';
export const thirdPartyAccessSlice = 'third-party-access';
export const updateSlice = 'update';

export type AppState = {
  [aiSlice]: AiState,
  [appConfigSlice]: AppConfigState,
  [portfolioSlice]: PortfolioState,
  [dividendAnnouncementSlice]: DividendAnnouncementState
  [notificationSlice]: NotificationState
  [securitySlice]: SecurityState
  [thirdPartyAccessSlice]: ThirdPartyAccessState
  [updateSlice]: UpdateState
};
