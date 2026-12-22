package de.as.traquity.portfolio.returns.position;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.portfolio.returns.api.model.PositionReturnsDto;
import org.mapstruct.Mapper;

@Mapper(config = MapStructConfig.class)
interface PositionReturnsMapper {

  PositionReturnsDto toDto(PositionReturns positionReturns);
}
