package de.as.traquity.portfolio.returns;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.portfolio.returns.api.model.PortfolioReturnsDto;
import org.mapstruct.Mapper;

@Mapper(config = MapStructConfig.class)
interface PortfolioReturnsMapper {

  PortfolioReturnsDto toPortfolioReturnsDto(PortfolioReturns portfolioReturns);
}
