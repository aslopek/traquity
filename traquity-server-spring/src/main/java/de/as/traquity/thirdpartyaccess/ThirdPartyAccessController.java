package de.as.traquity.thirdpartyaccess;

import de.as.traquity.common.authorization.CanAdministrate;
import de.as.traquity.thirdpartyaccess.api.controller.ThirdPartyAccessApiDelegate;
import de.as.traquity.thirdpartyaccess.api.model.ChallengeReadDto;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationRequestCreateDto;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationRequestDecisionDto;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationRequestReadDto;
import de.as.traquity.thirdpartyaccess.api.model.RegistrationWindowDto;
import de.as.traquity.thirdpartyaccess.api.model.SessionReadDto;
import de.as.traquity.thirdpartyaccess.api.model.ThirdPartyAppReadDto;
import de.as.traquity.thirdpartyaccess.challenge.ChallengeService;
import de.as.traquity.thirdpartyaccess.registration.RegistrationService;
import de.as.traquity.thirdpartyaccess.session.Session;
import de.as.traquity.thirdpartyaccess.thirdpartyapp.ThirdPartyAppService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;

/**
 * Serves the endpoints for registering third-party apps and managing their access.
 *
 * <p>Every {@code 201} is returned without a {@code Location} header, because there is no URL that helps the caller:
 * <ul>
 *   <li>{@link #createChallenge}: a challenge has no URL. It is only available in the response body.</li>
 *   <li>{@link #createRegistrationRequest}: the registration request no longer exists once it is decided. The URLs of the registered app
 *   and its session accept TraQuity's own token only.</li>
 *   <li>{@link #createRegistrationWindow}: there is only one registration window. Its URL has no id and is the one just called.</li>
 * </ul>
 */
@Controller
@RequiredArgsConstructor
class ThirdPartyAccessController implements ThirdPartyAccessApiDelegate {

  private final ThirdPartyAppService thirdPartyAppService;
  private final ThirdPartyAccessMapper thirdPartyAccessMapper;
  private final ChallengeService challengeService;
  private final RegistrationService registrationService;

  @Override
  public ResponseEntity<ChallengeReadDto> createChallenge() {
    ChallengeReadDto responseBody = thirdPartyAccessMapper.toDto(challengeService.createChallenge());
    return ResponseEntity.status(HttpStatus.CREATED).body(responseBody);
  }

  @Override
  public ResponseEntity<SessionReadDto> createRegistrationRequest(RegistrationRequestCreateDto registrationRequestCreateDto) {
    Session session = registrationService.register(thirdPartyAccessMapper.fromDto(registrationRequestCreateDto));
    return ResponseEntity.status(HttpStatus.CREATED).body(thirdPartyAccessMapper.toDto(session));
  }

  @Override
  @CanAdministrate
  public ResponseEntity<RegistrationWindowDto> createRegistrationWindow() {
    RegistrationWindowDto responseBody = thirdPartyAccessMapper.toDto(registrationService.openRegistrationWindow());
    return ResponseEntity.status(HttpStatus.CREATED).body(responseBody);
  }

  @Override
  @CanAdministrate
  public ResponseEntity<Void> deleteRegistrationWindow() {
    registrationService.closeRegistrationWindow();
    return ResponseEntity.noContent().build();
  }

  @Override
  @CanAdministrate
  public ResponseEntity<List<ThirdPartyAppReadDto>> getThirdPartyApps() {
    List<ThirdPartyAppReadDto> responseBody = thirdPartyAppService.getThirdPartyApps().stream().map(thirdPartyAccessMapper::toDto).toList();
    return ResponseEntity.ok(responseBody);
  }

  @Override
  @CanAdministrate
  public ResponseEntity<List<RegistrationRequestReadDto>> getRegistrationRequests() {
    List<RegistrationRequestReadDto> responseBody =
        registrationService.getRegistrationRequests().stream().map(thirdPartyAccessMapper::toDto).toList();
    return ResponseEntity.ok(responseBody);
  }

  @Override
  @CanAdministrate
  public ResponseEntity<Void> setRegistrationRequestDecision(Long requestId,
      RegistrationRequestDecisionDto registrationRequestDecisionDto) {
    registrationService.decide(requestId, thirdPartyAccessMapper.fromDto(registrationRequestDecisionDto));
    return ResponseEntity.noContent().build();
  }
}
