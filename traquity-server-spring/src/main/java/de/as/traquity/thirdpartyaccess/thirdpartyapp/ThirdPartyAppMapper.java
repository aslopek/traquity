package de.as.traquity.thirdpartyaccess.thirdpartyapp;

import de.as.traquity.common.config.MapStructConfig;
import java.time.OffsetDateTime;
import java.util.List;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(config = MapStructConfig.class)
interface ThirdPartyAppMapper {

  @Mapping(target = "registrationDate", expression = "java(entity.getCreatedAt().toLocalDate())")
  ThirdPartyApp fromEntity(ThirdPartyAppEntity entity, OffsetDateTime sessionExpiresAt);

  @Mapping(target = "id", ignore = true)
  @Mapping(target = "createdAt", ignore = true)
  @Mapping(target = "updatedAt", ignore = true)
  @Mapping(target = "version", ignore = true)
  ThirdPartyAppEntity toEntity(String name, byte[] publicKey, List<ThirdPartyAppPermission> permissions);
}
