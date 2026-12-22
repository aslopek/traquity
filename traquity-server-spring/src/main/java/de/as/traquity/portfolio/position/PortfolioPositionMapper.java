package de.as.traquity.portfolio.position;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.portfolio.position.api.model.PortfolioCompositionDto;
import de.as.traquity.portfolio.position.api.model.PortfolioPositionDto;
import org.mapstruct.Mapper;

@Mapper(config = MapStructConfig.class)
interface PortfolioPositionMapper {

  PortfolioCompositionDto toPortfolioCompositionDto(PortfolioComposition portfolioComposition);

  PortfolioPositionDto toPortfolioPositionDto(PortfolioPosition portfolioPosition);
}
