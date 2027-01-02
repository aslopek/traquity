package de.as.traquity.thirdpartyaccess;

import de.as.traquity.common.config.MapStructConfig;
import de.as.traquity.thirdpartyaccess.api.model.ChallengeReadDto;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationRequestCreateDto;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationRequestDecisionDto;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationRequestReadDto;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationWindowDto;
import de.as.traquity.thirdpartyaccess.api.model.SessionReadDto;
import de.as.traquity.thirdpartyaccess.api.model.ThirdPartyAppReadDto;
import de.as.traquity.thirdpartyaccess.challenge.Challenge;
import de.as.traquity.thirdpartyaccess.registration.RegistrationRequest;
import de.as.traquity.thirdpartyaccess.registration.RegistrationRequestDecision;
import de.as.traquity.thirdpartyaccess.registration.RegistrationWindow;
import de.as.traquity.thirdpartyaccess.registration.WaitingRegistrationRequest;
import de.as.traquity.thirdpartyaccess.session.Session;
import de.as.traquity.thirdpartyaccess.thirdpartyapp.ThirdPartyApp;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(config = MapStructConfig.class)
interface ThirdPartyAccessMapper {

  @Mapping(target = "challenge", source = "value")
  ChallengeReadDto toDto(Challenge challenge);

  @Mapping(target = "challenge.value", source = "challenge")
  RegistrationRequest fromDto(RegistrationRequestCreateDto registrationRequestCreateDto);

  RegistrationRequestDecision fromDto(RegistrationRequestDecisionDto registrationRequestDecisionDto);

  RegistrationWindowDto toDto(RegistrationWindow registrationWindow);

  RegistrationRequestReadDto toDto(WaitingRegistrationRequest waitingRegistrationRequest);

  SessionReadDto toDto(Session session);

  ThirdPartyAppReadDto toDto(ThirdPartyApp thirdPartyApp);
}
