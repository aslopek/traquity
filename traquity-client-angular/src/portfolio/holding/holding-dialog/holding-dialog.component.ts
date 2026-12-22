import {Component, inject} from '@angular/core';
import {MAT_DIALOG_DATA, MatDialogRef} from '@angular/material/dialog';
import {MatTabsModule} from '@angular/material/tabs';
import {SecurityLogoComponent} from '../../../common/components/security-logo/security-logo.component';
import {TitleToolbarComponent} from '../../../common/components/title-toolbar/title-toolbar.component';
import {SecurityNamePipe} from '../../../common/pipe/security-name.pipe';
import {ReturnsBreakdownComponent} from '../../returns-breakdown/returns-breakdown.component';
import {LotViewComponent} from '../lot-view/lot-view.component';
import {SellSimulationComponent} from '../sell-simulation/sell-simulation.component';
import {HoldingDialogStore} from './store/holding-dialog.store';

export type HoldingDialogData = {
  portfolioIds: number[];
  securityIds: number[];
  displayName: string;
};

@Component({
  selector: 'app-holding-dialog',
  imports: [
    TitleToolbarComponent, MatTabsModule, LotViewComponent, SellSimulationComponent, ReturnsBreakdownComponent,
    SecurityNamePipe, SecurityLogoComponent
  ],
  providers: [HoldingDialogStore],
  templateUrl: './holding-dialog.component.html',
  styleUrl: './holding-dialog.component.scss',
})
export class HoldingDialogComponent {
  protected readonly dialogData: HoldingDialogData = inject(MAT_DIALOG_DATA);
  private readonly dialogRef: MatDialogRef<HoldingDialogComponent> = inject(MatDialogRef);

  protected close(): void {
    this.dialogRef.close();
  }
}
