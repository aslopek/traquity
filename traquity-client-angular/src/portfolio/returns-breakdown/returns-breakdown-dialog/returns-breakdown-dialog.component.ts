import {Component, computed, inject, Signal} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {MatTooltipModule} from '@angular/material/tooltip';
import {SecurityLogoComponent} from '../../../common/components/security-logo/security-logo.component';
import {TitleToolbarComponent} from '../../../common/components/title-toolbar/title-toolbar.component';
import {PortfolioHolding} from '../../../gen/api/portfolio-holding';
import {ReturnsBreakdownComponent} from '../returns-breakdown.component';
import {breakdownSecurityIds} from './breakdown-security-ids';

export type ReturnsBreakdownDialogHolding = Pick<PortfolioHolding, 'securityIds' | 'displayName'>;

export type ReturnsBreakdownDialogData = {
  title: string
  portfolioIds: number[]
  holdings: ReturnsBreakdownDialogHolding[]
};

@Component({
  selector: 'app-returns-breakdown-dialog',
  imports: [TitleToolbarComponent, SecurityLogoComponent, MatTooltipModule, ReturnsBreakdownComponent],
  templateUrl: './returns-breakdown-dialog.component.html',
  styleUrl: './returns-breakdown-dialog.component.scss',
})
export class ReturnsBreakdownDialogComponent {
  protected readonly dialogData: ReturnsBreakdownDialogData = inject(MAT_DIALOG_DATA);
  private readonly dialogRef: MatDialogRef<ReturnsBreakdownDialogComponent> = inject(MatDialogRef);

  protected readonly securityIds: Signal<number[] | undefined> = computed(
    (): number[] | undefined => breakdownSecurityIds(this.dialogData.holdings)
  );

  protected close(): void {
    this.dialogRef.close();
  }
}
