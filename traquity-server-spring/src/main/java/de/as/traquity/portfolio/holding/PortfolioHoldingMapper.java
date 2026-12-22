package de.as.traquity.portfolio.holding;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.portfolio.holding.api.model.PortfolioCompositionDto;
import de.as.traquity.portfolio.holding.api.model.PortfolioHoldingDto;
import org.mapstruct.Mapper;

@Mapper(config = MapStructConfig.class)
interface PortfolioHoldingMapper {

  PortfolioCompositionDto toPortfolioCompositionDto(PortfolioComposition portfolioComposition);

  PortfolioHoldingDto toPortfolioHoldingDto(PortfolioHolding portfolioHolding);
}
