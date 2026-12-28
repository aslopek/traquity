package de.as.traquity.thirdpartyaccess.thirdpartyapp;

import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.ConflictException;
import de.as.traquity.thirdpartyaccess.session.SessionService;
import java.time.OffsetDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
class ThirdPartyAppServiceImpl implements ThirdPartyAppService {

  private final ThirdPartyAppRepository thirdPartyAppRepository;
  private final ThirdPartyAppMapper thirdPartyAppMapper;
  private final SessionService sessionService;

  @Override
  public List<ThirdPartyApp> getThirdPartyApps() {
    Map<Long, OffsetDateTime> expirations = sessionService.getExpirationsByThirdPartyAppId();
    return thirdPartyAppRepository.findAll().stream()
        .map(entity -> thirdPartyAppMapper.fromEntity(entity, expirations.get(entity.getId())))
        .toList();
  }

  @Override
  @Transactional
  public ThirdPartyApp createThirdPartyApp(String name, byte[] publicKey, List<ThirdPartyAppPermission> permissions)
      throws ConflictException {
    try {
      ThirdPartyAppEntity saved = thirdPartyAppRepository.saveAndFlush(thirdPartyAppMapper.toEntity(name, publicKey, permissions));
      return thirdPartyAppMapper.fromEntity(saved, null);
    } catch (DataIntegrityViolationException e) {
      throw new ConflictException();
    }
  }

  @Override
  public void verifyUnregistered(String name, byte[] publicKey) throws ConflictException {
    if (thirdPartyAppRepository.existsByNameIgnoreCaseOrPublicKey(name, publicKey)) {
      throw new ConflictException();
    }
  }

  @Override
  public void verifyPermissions(List<ThirdPartyAppPermission> permissions) throws BadRequestException {
    if (permissions == null) {
      throw new BadRequestException();
    }

    Set<Area> areas = new HashSet<>();
    for (ThirdPartyAppPermission permission : permissions) {
      if (permission == null || !areas.add(permission.area()) || !permission.area().offers(permission.access())) {
        throw new BadRequestException();
      }
    }
  }
}
