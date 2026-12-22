import {Component} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatDialogRef} from '@angular/material/dialog';
import {MatInputModule} from '@angular/material/input';
import {CurrencySelectComponent} from '../../common/components/currency-select/currency-select.component';
import {TitleToolbarComponent} from '../../common/components/title-toolbar/title-toolbar.component';
import {Store} from '@ngrx/store';
import {AppState} from '../../store/app.state';
import {PortfolioActions} from '../../store/portfolio/portfolio.actions';

@Component({
  selector: 'app-portfolio-create',
  imports: [
    MatInputModule,
    FormsModule,
    MatButtonModule,
    CurrencySelectComponent,
    TitleToolbarComponent,
  ],
  templateUrl: './portfolio-create.component.html',
  styleUrl: './portfolio-create.component.scss',
})
export class PortfolioCreateComponent {
  protected name: string = '';
  protected currency: string | undefined = undefined;

  constructor(
    private readonly dialogRef: MatDialogRef<PortfolioCreateComponent>,
    private readonly store: Store<AppState>,
  ) {
  }

  protected setCurrency(newCurrency: string | undefined): void {
    this.currency = newCurrency;
  }

  protected async createPortfolio(): Promise<void> {
    if (this.currency === undefined) {
      return;
    }
    this.store.dispatch(
      PortfolioActions.addPortfolio({
        portfolio: {
          name: this.name,
          currency: this.currency,
        },
      }),
    );
    this.dialogRef.close(null);
  }

  protected cancel(): void {
    this.dialogRef.close(null);
  }
}
