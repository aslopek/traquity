import {beforeEach, describe, expect, it} from '@jest/globals';
import {CertificateFingerprintPipe} from './certificate-fingerprint.pipe';

describe('CertificateFingerprintPipe', (): void => {
  let pipe: CertificateFingerprintPipe;

  beforeEach((): void => {
    pipe = new CertificateFingerprintPipe();
  });

  it('groups the hex digits by four', (): void => {
    expect(pipe.transform('0D:F1:F7:E7:55:DC:F3:AB:A3:CB:44:2F:B5:96:DC:B6:5F:0E:41:DA:9B:A9:CE:28:9B:E8:8C:0E:34:63:EC:D1'))
      .toBe('0DF1 F7E7 55DC F3AB A3CB 442F B596 DCB6 5F0E 41DA 9BA9 CE28 9BE8 8C0E 3463 ECD1');
  });

  it('returns lower case hex digits in upper case', (): void => {
    expect(pipe.transform('0d:f1:f7:e7:55:dc:f3:ab:a3:cb:44:2f:b5:96:dc:b6:5f:0e:41:da:9b:a9:ce:28:9b:e8:8c:0e:34:63:ec:d1'))
      .toBe('0DF1 F7E7 55DC F3AB A3CB 442F B596 DCB6 5F0E 41DA 9BA9 CE28 9BE8 8C0E 3463 ECD1');
  });

  it('returns an en dash without a fingerprint', (): void => {
    expect(pipe.transform(null)).toBe('–');
  });
});
