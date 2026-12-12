import {Pipe, PipeTransform} from '@angular/core';

@Pipe({name: 'platformLabel'})
export class PlatformLabelPipe implements PipeTransform {

  /**
   * @param platform the platform as Node names it
   * @returns the platform's name as its vendor writes it, or `platform` unchanged for a platform without a label
   */
  transform(platform: string): string {
    switch (platform) {
      case 'win32':
        return 'Windows';
      case 'darwin':
        return 'macOS';
      case 'linux':
        return 'Linux';
      default:
        return platform;
    }
  }
}
