import {Component, input, InputSignal, ViewEncapsulation} from '@angular/core';
import {ReleaseNotesPipe} from './release-notes.pipe';

@Component({
  selector: 'app-release-notes',
  imports: [ReleaseNotesPipe],
  templateUrl: 'release-notes.component.html',
  styleUrl: 'release-notes.component.scss',
  // emulated encapsulation never reaches elements bound as HTML; the block class scopes the stylesheet instead
  encapsulation: ViewEncapsulation.None,
})
export class ReleaseNotesComponent {

  readonly notes: InputSignal<string> = input.required<string>();
}
