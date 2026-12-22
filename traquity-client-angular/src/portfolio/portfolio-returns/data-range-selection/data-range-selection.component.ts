import {Component, inject, Signal} from '@angular/core';
import {PortfolioReturnsStore, ReadablePortfolioReturnsStore} from '../store/portfolio-returns.store';
import {DataRange} from '../../../common/types/data-range';
import {MatButtonToggle, MatButtonToggleGroup} from '@angular/material/button-toggle';

@Component({
  selector: 'app-data-range-selection',
  imports: [
    MatButtonToggleGroup,
    MatButtonToggle
  ],
  templateUrl: './data-range-selection.component.html',
  styleUrl: './data-range-selection.component.scss',
})
export class DataRangeSelectionComponent {

  private readonly portfolioReturnsStore: ReadablePortfolioReturnsStore = inject(PortfolioReturnsStore);
  protected readonly dataRange: Signal<DataRange> = this.portfolioReturnsStore.dataRange;

  protected setDataRange(dataRange: DataRange): void {
    this.portfolioReturnsStore.setDataRange(dataRange);
  }
}
