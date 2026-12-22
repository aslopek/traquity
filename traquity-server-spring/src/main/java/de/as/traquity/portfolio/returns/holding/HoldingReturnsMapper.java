package de.as.traquity.portfolio.returns.holding;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.portfolio.returns.api.model.HoldingReturnsDto;
import org.mapstruct.Mapper;

@Mapper(config = MapStructConfig.class)
interface HoldingReturnsMapper {

  HoldingReturnsDto toDto(HoldingReturns holdingReturns);
}
