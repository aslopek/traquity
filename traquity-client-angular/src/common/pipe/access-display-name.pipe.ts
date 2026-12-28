import {Pipe, PipeTransform} from '@angular/core';
import {Access} from '../../gen/api/third-party-access';

@Pipe({
  standalone: true,
  name: 'accessDisplayName'
})
export class AccessDisplayNamePipe implements PipeTransform {

  transform(access: Access): string {
    switch (access) {
      case Access.READ:
        return 'Read';
      case Access.READ_WRITE:
        return 'Read & Write';
    }
  }
}
