import {Pipe, PipeTransform} from '@angular/core';
import {DownloadPhase} from '../types/download-progress';

@Pipe({name: 'downloadPhaseLabel'})
export class DownloadPhaseLabelPipe implements PipeTransform {

  /**
   * @param phase the phase of the download
   * @returns the caption for the phase, or `undefined` for the downloading phase
   */
  transform(phase: DownloadPhase): string | undefined {
    switch (phase) {
      case 'verifying':
        return 'Verifying…';
      case 'unpacking':
        return 'Unpacking…';
      case 'installing':
        return 'Installing…';
      default:
        return undefined;
    }
  }
}
