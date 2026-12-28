import {Pipe, PipeTransform} from '@angular/core';

@Pipe({
  name: 'certificateFingerprint'
})
export class CertificateFingerprintPipe implements PipeTransform {

  transform(fingerprint: string | null): string {
    return fingerprint?.replaceAll(':', '').toUpperCase().match(/.{4}/g)?.join(' ') ?? '–';
  }
}
