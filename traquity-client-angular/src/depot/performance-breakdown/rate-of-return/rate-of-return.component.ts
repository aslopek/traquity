import {Component, input, InputSignal} from '@angular/core';
import {MatTooltipModule} from '@angular/material/tooltip';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';

@Component({
  selector: 'app-rate-of-return',
  imports: [MatTooltipModule, TqPercentPipe],
  templateUrl: './rate-of-return.component.html',
})
export class RateOfReturnComponent {

  readonly rate: InputSignal<number | undefined> = input.required<number | undefined>();
  readonly perAnnum: InputSignal<boolean> = input<boolean>(false);
}
