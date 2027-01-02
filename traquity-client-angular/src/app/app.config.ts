import {IMAGE_CONFIG, registerLocaleData} from '@angular/common';
import {provideHttpClient, withXhr} from '@angular/common/http';
import localeDe from '@angular/common/locales/de';
import localeDeExtra from '@angular/common/locales/extra/de';
import {ApplicationConfig, importProvidersFrom, inject, provideAppInitializer,} from '@angular/core';
import {MatIconRegistry} from '@angular/material/icon';
import {DateAdapter, MatNativeDateModule} from '@angular/material/core';
import {provideRouter} from '@angular/router';
import {TqDateAdapter} from '../common/date/tq-date-adapter';
import {configurePdfWorker} from '../common/pdf/configure-pdf-worker';
import {TqDatePipe} from '../common/pipe/tq-date.pipe';
import {provideEffects} from '@ngrx/effects';
import {provideStore} from '@ngrx/store';
import {AiEffects} from '../store/ai/ai.effects';
import {aiReducer} from '../store/ai/ai.reducer';
import {AppConfigEffects} from '../store/app-config/app-config.effects';
import {appConfigReducer} from '../store/app-config/app-config.reducer';
import {DividendAnnouncementEffects} from '../store/dividend-announcement/dividend-announcement.effects';
import {dividendAnnouncementReducer} from '../store/dividend-announcement/dividend-announcement.reducer';
import {NotificationEffects} from '../store/notification/notification.effects';
import {notificationReducer} from '../store/notification/notification.reducer';
import {ThirdPartyAccessEffects} from '../store/third-party-access/third-party-access.effects';
import {thirdPartyAccessReducer} from '../store/third-party-access/third-party-access.reducer';
import {UpdateEffects} from '../store/update/update.effects';
import {updateReducer} from '../store/update/update.reducer';
import {apiProviders, backendSocketProvider} from './api.providers';
import {routes} from './app.routes';
import {initializeStartup} from './startup/startup.initializer';
import {BarChart, LineChart, PieChart} from 'echarts/charts';
import * as echarts from 'echarts/core';
import {provideEchartsCore} from 'ngx-echarts';
import {SVGRenderer} from 'echarts/renderers';
import {GridComponent, LegendComponent, TooltipComponent,} from 'echarts/components';
import {
  aiSlice,
  appConfigSlice,
  dividendAnnouncementSlice,
  notificationSlice,
  portfolioSlice,
  securitySlice,
  thirdPartyAccessSlice,
  updateSlice,
} from '../store/app.state';
import {securityReducer} from '../store/security/security.reducer';
import {SecurityEffects} from '../store/security/security.effects';
import {portfolioReducer} from '../store/portfolio/portfolio.reducer';
import {PortfolioEffects} from '../store/portfolio/portfolio.effects';

registerLocaleData(localeDe, 'de-DE', localeDeExtra);

// A pdf.js global, so it is set once for the application and not per parse.
configurePdfWorker();

export function initialize() {
  return (): Promise<void> => {
    /** Async initialization can take place here. */
    return new Promise<void>((resolve) => resolve());
  };
}

echarts.use([
  BarChart,
  GridComponent,
  LegendComponent,
  LineChart,
  PieChart,
  SVGRenderer,
  TooltipComponent,
]);

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withXhr()),
    ...apiProviders,
    backendSocketProvider,
    provideEchartsCore({echarts}),
    provideStore({
      [aiSlice]: aiReducer,
      [appConfigSlice]: appConfigReducer,
      [portfolioSlice]: portfolioReducer,
      [dividendAnnouncementSlice]: dividendAnnouncementReducer,
      [notificationSlice]: notificationReducer,
      [securitySlice]: securityReducer,
      [thirdPartyAccessSlice]: thirdPartyAccessReducer,
      [updateSlice]: updateReducer,
    }),
    provideEffects(
      AiEffects,
      AppConfigEffects,
      PortfolioEffects,
      DividendAnnouncementEffects,
      NotificationEffects,
      SecurityEffects,
      ThirdPartyAccessEffects,
      UpdateEffects),
    importProvidersFrom(MatNativeDateModule),
    TqDatePipe,
    {provide: DateAdapter, useClass: TqDateAdapter},
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined', 'mat-ligature-font');
    }),
    provideAppInitializer(() => initializeStartup()),
    {
      provide: IMAGE_CONFIG,
      useValue: {
        disableImageSizeWarning: true,
        disableImageLazyLoadWarning: true,
      },
    },
    provideAppInitializer(() => {
      const initializerFn = initialize();
      return initializerFn();
    }),
  ],
};
