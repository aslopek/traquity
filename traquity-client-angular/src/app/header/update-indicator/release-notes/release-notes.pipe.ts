import {Pipe, PipeTransform} from '@angular/core';
import {marked} from 'marked';

@Pipe({name: 'releaseNotes'})
export class ReleaseNotesPipe implements PipeTransform {

  /**
   * @param notes the release notes as Markdown
   * @returns the release notes as HTML
   */
  transform(notes: string): string {
    return marked.parse(notes, {async: false});
  }
}
