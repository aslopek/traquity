import {Component, inject, Signal} from '@angular/core';
import {PortfolioReturnsStore, ReadablePortfolioReturnsStore} from '../store/portfolio-returns.store';
import {DateRange} from '../../../common/types/date-range';
import {MatButtonToggle, MatButtonToggleGroup} from '@angular/material/button-toggle';

@Component({
  selector: 'app-date-range-selection',
  imports: [
    MatButtonToggleGroup,
    MatButtonToggle
  ],
  templateUrl: './date-range-selection.component.html',
  styleUrl: './date-range-selection.component.scss',
})
export class DateRangeSelectionComponent {

  private readonly portfolioReturnsStore: ReadablePortfolioReturnsStore = inject(PortfolioReturnsStore);
  protected readonly dateRange: Signal<DateRange> = this.portfolioReturnsStore.dateRange;

  protected setDateRange(dateRange: DateRange): void {
    this.portfolioReturnsStore.setDateRange(dateRange);
  }
}
