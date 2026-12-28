import {Pipe, PipeTransform} from '@angular/core';
import {Area} from '../../gen/api/third-party-access';

@Pipe({
  standalone: true,
  name: 'areaDisplayName'
})
export class AreaDisplayNamePipe implements PipeTransform {

  transform(area: Area): string {
    switch (area) {
      case Area.SECURITIES:
        return 'Securities';
      case Area.HISTORICAL_SECURITY_PRICES:
        return 'Historical Security Prices';
      case Area.DIVIDEND_ANNOUNCEMENTS:
        return 'Dividend Announcements';
      case Area.PORTFOLIOS:
        return 'Portfolios';
      case Area.TRANSACTIONS:
        return 'Transactions';
      case Area.HOLDINGS:
        return 'Holdings';
      case Area.DIVIDENDS:
        return 'Dividends';
      case Area.RETURNS:
        return 'Returns';
      case Area.CURRENCIES:
        return 'Currencies';
      case Area.OWN_SETTINGS:
        return 'Own Settings';
    }
  }
}
