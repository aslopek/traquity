import {Component, Signal, signal, WritableSignal,} from '@angular/core';
import {MatIcon} from '@angular/material/icon';
import {MatTabsModule} from '@angular/material/tabs';
import {PortfolioRead} from '../../gen/api/portfolio';
import {DividendPageComponent} from '../dividend/dividend-page/dividend-page.component';
import {PositionPageComponent} from '../position/position-page/position-page.component';
import {TransactionPageComponent} from '../transaction/transaction-page/transaction-page.component';
import {Store} from '@ngrx/store';
import {AppState} from '../../store/app.state';
import {selectableTabs, selectedPortfolios, selectedTab,} from '../../store/portfolio/portfolio.selector';
import {PortfolioTab} from '../../store/portfolio/portfolio-tabs';
import {SelectablePortfolioTabs} from '../../store/portfolio/selectors/get-selectable-portfolio-tabs.selector';
import {PortfolioActions} from '../../store/portfolio/portfolio.actions';
import {PortfolioReturnsComponent} from '../portfolio-returns/portfolio-returns.component';

@Component({
  selector: 'app-portfolio-page',
  imports: [
    MatTabsModule,
    MatIcon,
    TransactionPageComponent,
    PositionPageComponent,
    DividendPageComponent,
    PortfolioReturnsComponent,
  ],
  templateUrl: 'portfolio-page.component.html',
  styleUrls: ['portfolio-page.component.scss'],
})
export class PortfolioPageComponent {
  protected readonly selectableTabs: Signal<SelectablePortfolioTabs>;
  protected readonly selectedPortfolios: Signal<PortfolioRead[]>;
  protected readonly selectedTab: Signal<PortfolioTab>;
  protected readonly renderTabContent: WritableSignal<boolean>;

  constructor(private readonly store: Store<AppState>) {
    this.selectableTabs = store.selectSignal(selectableTabs);
    this.selectedPortfolios = store.selectSignal(selectedPortfolios);
    this.selectedTab = store.selectSignal(selectedTab);
    this.renderTabContent = signal<boolean>(true);
  }

  protected async onTabSelect(tabIndex: number): Promise<void> {
    this.renderTabContent.set(false);
    switch (tabIndex) {
      case 0:
        this.store.dispatch(
          PortfolioActions.selectPortfolioTab({
            tab: {
              index: 0,
              tab: 'positions',
            },
          }),
        );
        break;
      case 1:
        this.store.dispatch(
          PortfolioActions.selectPortfolioTab({
            tab: {
              index: 1,
              tab: 'dividends',
            },
          }),
        );
        break;
      case 2:
        this.store.dispatch(
          PortfolioActions.selectPortfolioTab({
            tab: {
              index: 2,
              tab: 'performance',
            }
          })
        );
        break;
      case 3:
        this.store.dispatch(
          PortfolioActions.selectPortfolioTab({
            tab: {
              index: 3,
              tab: 'transactions',
            },
          }),
        );
        break;
    }
  }

  protected onAnimationDone(): void {
    this.renderTabContent.set(true);
  }
}
