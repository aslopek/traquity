import {Component, Inject, Signal, signal,} from '@angular/core';
import {ReactiveFormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {MatFormFieldModule} from '@angular/material/form-field';
import {MatIconModule} from '@angular/material/icon';
import {MatInputModule} from '@angular/material/input';
import {PortfolioRead} from '../../gen/api/portfolio';
import {TitleToolbarComponent} from '../../common/components/title-toolbar/title-toolbar.component';
import {Store} from '@ngrx/store';
import {AppState} from '../../store/app.state';
import {PortfolioActions} from '../../store/portfolio/portfolio.actions';

export type PortfolioDeleteComponentDialogData = {
  portfolio: PortfolioRead;
};

@Component({
  selector: 'app-portfolio-delete',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ReactiveFormsModule,
    TitleToolbarComponent,
  ],
  templateUrl: './portfolio-delete.component.html',
  styleUrl: './portfolio-delete.component.scss',
})
export class PortfolioDeleteComponent {
  protected readonly portfolio: Signal<PortfolioRead>;

  constructor(
    private readonly dialogRef: MatDialogRef<PortfolioDeleteComponent>,
    @Inject(MAT_DIALOG_DATA) dialogData: PortfolioDeleteComponentDialogData,
    private readonly store: Store<AppState>,
  ) {
    this.portfolio = signal<PortfolioRead>(dialogData.portfolio).asReadonly();
  }

  deletePortfolio(): void {
    this.store.dispatch(
      PortfolioActions.deletePortfolio({
        portfolioId: this.portfolio().id,
      }),
    );
    this.dialogRef.close(true);
  }

  cancel(): void {
    this.dialogRef.close(false);
  }
}
