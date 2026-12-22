import {Pipe, PipeTransform} from '@angular/core';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';
import {DividendYield} from '../../../gen/api/portfolio-dividend';
import {dividendYieldCell, YieldCell, YieldColumn} from './dividend-yield-cell';

@Pipe({name: 'dividendYieldLabel'})
export class DividendYieldLabelPipe implements PipeTransform {

  constructor(private readonly tqPercentPipe: TqPercentPipe) {
  }

  /**
   * Builds the text of a yield cell: the per-year percentage for a reported yield, `∞` for an unbounded one, an empty string otherwise.
   *
   * @param dividendYield the dividend yield to read
   * @param column the yield column to read
   * @param useGrossValues whether the gross or the net yield is read
   * @returns the cell text
   */
  transform(dividendYield: DividendYield, column: YieldColumn, useGrossValues: boolean): string {
    const cell: YieldCell = dividendYieldCell(dividendYield, column, useGrossValues);
    switch (cell.kind) {
      case 'rate':
        return this.tqPercentPipe.transform(cell.value, '1.2-2', true);
      case 'unbounded':
        return '∞';
      case 'empty':
        return '';
    }
  }
}
