import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';
import {DividendYield} from '../../../gen/api/portfolio-dividend';
import {dividendYieldFactory} from '../../../testing/dividend-yield.factory';
import {dividendYieldCell} from './dividend-yield-cell';
import {DividendYieldLabelPipe} from './dividend-yield-label.pipe';

jest.mock('./dividend-yield-cell', () => ({
  dividendYieldCell: jest.fn()
}));

describe('DividendYieldLabelPipe', (): void => {
  let dividendYield: DividendYield;
  let dividendYieldCellMock: jest.Mock<typeof dividendYieldCell>;
  let transformMock: jest.Mock<TqPercentPipe['transform']>;
  let pipe: DividendYieldLabelPipe;

  beforeEach((): void => {
    dividendYield = dividendYieldFactory();
    dividendYieldCellMock = dividendYieldCell as jest.Mock<typeof dividendYieldCell>;
    dividendYieldCellMock.mockReset();
    dividendYieldCellMock.mockReturnValue({
      kind: 'rate',
      value: 0.07
    });
    transformMock = jest.fn((): string => '7.00 % p.a.');
    pipe = new DividendYieldLabelPipe({transform: transformMock} as unknown as TqPercentPipe);
  });

  it('labels a rate as a per-year percentage', (): void => {
    expect(pipe.transform(dividendYield, 'ttmCurrentYield', false)).toBe('7.00 % p.a.');
    expect(transformMock).toHaveBeenCalledTimes(1);
    expect(transformMock).toHaveBeenCalledWith(0.07, '1.2-2', true);
  });

  it('reads the cell of the given yield, column and side', (): void => {
    pipe.transform(dividendYield, 'ttmCurrentYield', false);

    expect(dividendYieldCellMock).toHaveBeenCalledTimes(1);
    expect(dividendYieldCellMock).toHaveBeenCalledWith(dividendYield, 'ttmCurrentYield', false);
  });

  it('labels an unbounded yield as the infinity symbol without a percentage', (): void => {
    dividendYieldCellMock.mockReturnValue({kind: 'unbounded'});

    expect(pipe.transform(dividendYield, 'ttmYieldOnCost', true)).toBe('∞');
    expect(transformMock).not.toHaveBeenCalled();
  });

  it('labels an empty cell as an empty string', (): void => {
    dividendYieldCellMock.mockReturnValue({kind: 'empty'});

    expect(pipe.transform(dividendYield, 'yieldOnCost', true)).toBe('');
    expect(transformMock).not.toHaveBeenCalled();
  });
});
