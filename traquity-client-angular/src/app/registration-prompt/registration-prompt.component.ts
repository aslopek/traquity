import {Component, inject} from '@angular/core';
import {MatButton} from '@angular/material/button';
import {MAT_DIALOG_DATA} from '@angular/material/dialog';
import {MatFormField} from '@angular/material/form-field';
import {MatOption, MatSelect} from '@angular/material/select';
import {TitleToolbarComponent} from '../../common/components/title-toolbar/title-toolbar.component';
import {AccessDisplayNamePipe} from '../../common/pipe/access-display-name.pipe';
import {AreaDisplayNamePipe} from '../../common/pipe/area-display-name.pipe';
import {accessesByArea, areas} from '../../common/third-party-access/accesses-by-area';
import {Access, Area, RegistrationRequestRead} from '../../gen/api/third-party-access';
import {ReadableRegistrationPromptStore, registrationPromptStore} from './store/registration-prompt.store';

@Component({
  selector: 'app-registration-prompt',
  imports: [
    AccessDisplayNamePipe,
    AreaDisplayNamePipe,
    MatButton,
    MatFormField,
    MatOption,
    MatSelect,
    TitleToolbarComponent,
  ],
  providers: [registrationPromptStore],
  templateUrl: 'registration-prompt.component.html',
  styleUrl: 'registration-prompt.component.scss',
})
export class RegistrationPromptComponent {

  protected readonly store: ReadableRegistrationPromptStore = inject(registrationPromptStore);
  protected readonly request: RegistrationRequestRead = inject<RegistrationRequestRead>(MAT_DIALOG_DATA);
  protected readonly areas: readonly Area[] = areas;
  protected readonly accessesByArea: Readonly<Record<Area, readonly Access[]>> = accessesByArea;
}
