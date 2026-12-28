import {Component, effect, EffectCleanupRegisterFn, inject, Signal, untracked} from '@angular/core';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {Store} from '@ngrx/store';
import {RegistrationRequestRead} from '../../../gen/api/third-party-access';
import {AppState} from '../../../store/app.state';
import {getWaitingRegistrationRequest} from '../../../store/third-party-access/third-party-access.selector';
import {RegistrationPromptComponent} from '../registration-prompt.component';

@Component({
  selector: 'app-registration-prompt-host',
  template: '',
})
export class RegistrationPromptHostComponent {

  private readonly dialog: MatDialog = inject(MatDialog);
  private readonly request: Signal<RegistrationRequestRead | null> = inject<Store<AppState>>(Store).selectSignal(getWaitingRegistrationRequest, {
      // the same request is loaded more than once. Its prompt must not start over.
      equal: (a: RegistrationRequestRead | null, b: RegistrationRequestRead | null): boolean => a?.id === b?.id
    });

  constructor() {
    effect((onCleanup: EffectCleanupRegisterFn): void => {
      const request: RegistrationRequestRead | null = this.request();
      if (request == null) {
        return;
      }

      const dialogRef: MatDialogRef<RegistrationPromptComponent> = untracked((): MatDialogRef<RegistrationPromptComponent> => this.openPrompt(request));
      onCleanup((): void => dialogRef.close());
    });
  }

  private openPrompt(request: RegistrationRequestRead): MatDialogRef<RegistrationPromptComponent> {
    return this.dialog.open(RegistrationPromptComponent, {
      width: '52rem',
      maxHeight: '85vh',
      panelClass: 'mat-app-background',
      autoFocus: false,
      closeOnNavigation: false,
      disableClose: true,
      data: request,
    });
  }
}
