import {Component, inject, Signal,} from '@angular/core';
import {MatButtonModule} from '@angular/material/button';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {MatSlideToggleModule} from '@angular/material/slide-toggle';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatSelectModule} from '@angular/material/select';
import {MatTooltipModule} from '@angular/material/tooltip';
import html2canvas from 'html2canvas-pro';
import {PortfolioRead} from '../../../gen/api/portfolio';
import {chartToken} from '../../../common/chart/chart-token';
import {HoldingListComponent} from '../holding-list/holding-list.component';
import {HoldingPieChartComponent} from '../holding-pie-chart/holding-pie-chart.component';
import {Store} from '@ngrx/store';
import {AppState} from '../../../store/app.state';
import {
  holdingGroupBy,
  selectedPortfolios,
  selectedHoldingView,
  useHoldingPurchaseValues,
} from '../../../store/portfolio/portfolio.selector';
import {PortfolioActions} from '../../../store/portfolio/portfolio.actions';
import {SecurityActions} from '../../../store/security/security.actions';
import {holdingGroupAttributes} from '../../../store/portfolio/holding-grouping/holding-group-attributes';
import {HoldingGroupAttribute} from '../../../store/portfolio/holding-grouping/holding-group-attribute.type';
import {HoldingGroupBy} from '../../../store/portfolio/holding-grouping/holding-group.type';

type SelectedHoldingView = 'donut' | 'list';

@Component({
  selector: 'app-holding-page',
  imports: [
    HoldingPieChartComponent,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    MatSlideToggleModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatSelectModule,
    HoldingListComponent,
  ],
  templateUrl: './holding-page.component.html',
  styleUrl: './holding-page.component.scss',
})
export class HoldingPageComponent {
  protected readonly holdingGroupAttributes: readonly HoldingGroupAttribute[] = holdingGroupAttributes;

  protected readonly selectedPortfolios: Signal<PortfolioRead[]>;
  protected readonly usePurchaseValues: Signal<boolean>;
  protected readonly selectedView: Signal<SelectedHoldingView>;
  protected readonly groupBy: Signal<HoldingGroupBy>;
  private readonly store: Store<AppState> = inject(Store);

  constructor() {
    this.selectedPortfolios = this.store.selectSignal(selectedPortfolios);
    this.usePurchaseValues = this.store.selectSignal(useHoldingPurchaseValues);
    this.selectedView = this.store.selectSignal(selectedHoldingView);
    this.groupBy = this.store.selectSignal(holdingGroupBy);
    this.store.dispatch(SecurityActions.loadAllSecurities());
  }

  protected toggleUsePurchaseValues(): void {
    this.store.dispatch(
      PortfolioActions.setUseHoldingPurchaseValues({
        usePurchaseValues: !this.usePurchaseValues(),
      }),
    );
  }

  protected selectView(selectedView: SelectedHoldingView): void {
    this.store.dispatch(
      PortfolioActions.setSelectedHoldingView({
        selectedView,
      }),
    );
  }

  protected selectGroupBy(groupBy: HoldingGroupBy): void {
    this.store.dispatch(
      PortfolioActions.setHoldingGroupBy({
        groupBy,
      }),
    );
  }

  protected downloadImage(): void {
    const chart: HTMLDivElement = document.getElementById(
      'holding-view-container',
    ) as HTMLDivElement;
    chart.classList.add('screenshot');
    html2canvas(chart as HTMLElement, {
      useCORS: true,
      height: chart.scrollHeight,
      backgroundColor: chartToken('--tq-surface-canvas'),
    }).then((canvas) => {
      const link: HTMLAnchorElement = document.createElement('a');
      link.download = `${this.selectedPortfolios()[0].name} holdings.png`;
      link.href = canvas.toDataURL();
      link.click();
    });
    chart.classList.remove('screenshot');
  }
}
