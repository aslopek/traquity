import {Component, inject, Signal} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {Store} from '@ngrx/store';
import {AppState} from '../../../../store/app.state';
import {UpdateActions} from '../../../../store/update/update.actions';
import {isUpdateReady} from '../../../../store/update/update.selector';

@Component({
  selector: 'app-restart-to-update',
  imports: [
    MatButton,
  ],
  templateUrl: 'restart-to-update.component.html',
  styleUrl: 'restart-to-update.component.scss',
})
export class RestartToUpdateComponent {

  private readonly store: Store<AppState> = inject(Store);
  protected readonly updateReady: Signal<boolean> = this.store.selectSignal(isUpdateReady);

  protected restart(): void {
    this.store.dispatch(UpdateActions.restartToUpdate());
  }
}
