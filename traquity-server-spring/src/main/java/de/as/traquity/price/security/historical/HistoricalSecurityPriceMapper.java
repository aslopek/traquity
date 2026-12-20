package de.as.traquity.price.security.historical;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.price.security.historical.api.model.HistoricalSecurityPriceDto;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(config = MapStructConfig.class)
abstract class HistoricalSecurityPriceMapper {

  abstract HistoricalSecurityPrice fromEntity(HistoricalSecurityPriceEntity entity);

  @Mapping(target = "id", ignore = true)
  @Mapping(target = "createdAt", ignore = true)
  @Mapping(target = "updatedAt", ignore = true)
  abstract void copyInto(HistoricalSecurityPrice price, @MappingTarget HistoricalSecurityPriceEntity entity);

  @Mapping(target = "date", source = "day")
  @Mapping(target = "dataSourceId", ignore = true)
  abstract HistoricalSecurityPrice copyFor(HistoricalSecurityPrice inEffect, LocalDate day);

  abstract HistoricalSecurityPriceDto toDto(Long securityId, LocalDate date, BigDecimal price, String currency);
}
