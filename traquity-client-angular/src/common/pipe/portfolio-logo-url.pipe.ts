import {Pipe, PipeTransform} from '@angular/core';
import {PortfolioLogoApi} from '../../gen/api/portfolio';

@Pipe({
  name: 'portfolioLogoUrl',
})
export class PortfolioLogoUrlPipe implements PipeTransform {

  private readonly logoBasePath: string;

  constructor(portfolioLogoApi: PortfolioLogoApi) {
    this.logoBasePath = portfolioLogoApi.configuration.basePath ?? '';
  }

  transform(portfolioId: number): string {
    return `${this.logoBasePath}/portfolios/${portfolioId}/logo`;
  }
}
