package de.as.traquity.portfolio.returns.position;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.portfolio.returns.api.model.PositionPerformanceDto;
import org.mapstruct.Mapper;

@Mapper(config = MapStructConfig.class)
interface PositionPerformanceMapper {

  PositionPerformanceDto toDto(PositionPerformance positionPerformance);
}
