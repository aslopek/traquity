package de.as.traquity.portfolio;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.portfolio.api.model.PortfolioCreateDto;
import de.as.traquity.portfolio.api.model.PortfolioReadDto;
import de.as.traquity.portfolio.api.model.PortfolioUpdateDto;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(config = MapStructConfig.class)
interface PortfolioMapper {

  Portfolio fromEntity(PortfolioEntity portfolioEntity);

  @Mapping(target = "id", ignore = true)
  @Mapping(target = "version", ignore = true)
  Portfolio fromCreateDto(PortfolioCreateDto portfolioCreateDto);

  @Mapping(target = "id", ignore = true)
  Portfolio fromUpdateDto(PortfolioUpdateDto portfolioUpdateDto);

  @Mapping(target = "createdAt", ignore = true)
  @Mapping(target = "updatedAt", ignore = true)
  PortfolioEntity toEntity(Portfolio portfolio);

  @Mapping(target = "links", expression = "java(new de.as.traquity.portfolio.api.model.PortfolioLinksDto())")
  PortfolioReadDto toDto(Portfolio portfolio);
}
