import {Routes} from '@angular/router';
import {ConfigureComponent} from './configure/configure.component';
import {PortfolioPageComponent} from '../portfolio/portfolio-page/portfolio-page.component';
import {DividendsPageComponent} from '../dividends/dividends-page/dividends-page.component';
import {InsecureComponent} from './insecure/insecure.component';
import {SecurityPageComponent} from '../security/security-page/security-page.component';
import {SettingsPageComponent} from '../settings/settings-page/settings-page.component';
import {ShellComponent} from './shell/shell.component';
import {startupPhaseGuard} from './startup/startup-phase.guard';
import {UnlockComponent} from './unlock/unlock.component';

export const routes: Routes = [
  {
    path: 'unlock',
    component: UnlockComponent
  },
  {
    path: 'configure',
    component: ConfigureComponent
  },
  {
    path: 'insecure',
    component: InsecureComponent
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [startupPhaseGuard],
    children: [
      {path: 'securities', component: SecurityPageComponent},
      {path: 'portfolios', component: PortfolioPageComponent},
      {path: 'dividends', component: DividendsPageComponent},
      {path: 'settings', component: SettingsPageComponent},
      {path: '', pathMatch: 'full', redirectTo: 'securities'}
    ]
  }
];
