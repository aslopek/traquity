package de.as.traquity.depot.performance.position;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.depot.performance.api.model.PositionPerformanceDto;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(config = MapStructConfig.class)
interface PositionPerformanceMapper {

  @Mapping(target = "trueTimeWeightedRateOfReturn", ignore = true)
  @Mapping(target = "trueTimeWeightedRateOfReturnAnnualized", ignore = true)
  PositionPerformanceDto toDto(PositionPerformance positionPerformance);
}
