import {inject, Injectable} from '@angular/core';
import {Actions, createEffect} from '@ngrx/effects';
import {addErrorOn, AddErrorOnEffectArgs} from './effects/add-error-on.effect';

@Injectable()
export class NotificationEffects {

  private readonly actions$: Actions = inject(Actions);

  readonly addErrorOn = createEffect(() => addErrorOn({
    actions$: this.actions$
  } satisfies AddErrorOnEffectArgs));
}
