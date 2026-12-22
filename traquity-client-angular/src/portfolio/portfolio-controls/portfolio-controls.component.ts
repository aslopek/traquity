import {Component, Signal} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {MatTooltipModule} from '@angular/material/tooltip';
import {firstValueFrom} from 'rxjs';
import {TqIconComponent} from '../../common/components/tq-icon/tq-icon.component';
import {PortfolioLogoApi, PortfolioRead} from '../../gen/api/portfolio';
import {Store} from '@ngrx/store';
import {AppState} from '../../store/app.state';
import {selectedPortfolios} from '../../store/portfolio/portfolio.selector';
import {PortfolioLogoUrlPipe} from '../../common/pipe/portfolio-logo-url.pipe';
import {PortfolioSelectComponent} from '../portfolio-select/portfolio-select.component';

@Component({
  selector: 'app-portfolio-controls',
  imports: [
    PortfolioSelectComponent,
    MatIconModule,
    MatTooltipModule,
    TqIconComponent,
    PortfolioLogoUrlPipe,
  ],
  templateUrl: 'portfolio-controls.component.html',
  styleUrls: ['portfolio-controls.component.scss'],
})
export class PortfolioControlsComponent {
  protected readonly selectedPortfolios: Signal<PortfolioRead[]>;

  constructor(
    private readonly portfolioLogoApi: PortfolioLogoApi,
    private readonly store: Store<AppState>,
  ) {
    this.selectedPortfolios = this.store.selectSignal(selectedPortfolios);
  }

  protected async updateLogo(event: Event): Promise<void> {
    const files: FileList | null = (event.target as HTMLInputElement).files;
    const portfolios: PortfolioRead[] = this.selectedPortfolios();
    if (files != null && portfolios.length > 0) {
      await firstValueFrom(this.portfolioLogoApi.setLogo(portfolios[0].id, files[0]));
    }
  }
}
