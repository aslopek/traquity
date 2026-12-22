package de.as.traquity.portfolio.holding;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.portfolio.holding.api.model.LotDto;
import org.mapstruct.Mapper;

@Mapper(config = MapStructConfig.class)
interface LotMapper {

  LotDto toDto(Lot lot);
}
