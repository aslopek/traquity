import {Pipe, PipeTransform} from '@angular/core';
import {TqCurrencyPipe} from '../../common/pipe/tq-currency.pipe';
import {PositionReturns} from '../../gen/api/portfolio-returns';

@Pipe({
  name: 'costBasisBreakdown',
  pure: true
})
export class CostBasisBreakdownPipe implements PipeTransform {

  constructor(private readonly tqCurrencyPipe: TqCurrencyPipe) {
  }

  transform(returns: PositionReturns): string {
    const buys: string = this.tqCurrencyPipe.transform(-returns.buysGross, returns.currency);
    const taxes: string = this.tqCurrencyPipe.transform(-returns.taxes, returns.currency);
    const fees: string = this.tqCurrencyPipe.transform(-returns.fees, returns.currency);
    return `Buys ${buys} + Taxes ${taxes} + Fees ${fees}`;
  }
}
