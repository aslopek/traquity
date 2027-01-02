package de.as.traquity.thirdpartyaccess.registration;

import static de.as.traquity.common.authorization.TraquitySubject.REGISTRATION_REQUEST;
import static de.as.traquity.thirdpartyaccess.registration.RegistrationRequestDecision.Decision.ACCEPT;
import static java.nio.charset.StandardCharsets.UTF_8;
import static java.util.concurrent.TimeUnit.MILLISECONDS;

import de.as.traquity.common.authorization.TraquityChannel;
import de.as.traquity.common.error.BadRequestException;
import de.as.traquity.common.error.ConflictException;
import de.as.traquity.common.error.ForbiddenException;
import de.as.traquity.common.error.NotFoundException;
import de.as.traquity.common.error.UnauthorizedException;
import de.as.traquity.common.tls.ServerIdentity;
import de.as.traquity.thirdpartyaccess.challenge.ChallengeService;
import de.as.traquity.thirdpartyaccess.session.Session;
import de.as.traquity.thirdpartyaccess.session.SessionService;
import de.as.traquity.thirdpartyaccess.thirdpartyapp.ThirdPartyApp;
import de.as.traquity.thirdpartyaccess.thirdpartyapp.ThirdPartyAppService;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicLong;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.ContextClosedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
class RegistrationServiceImpl implements RegistrationService {

  private static final byte[] PROOF_LABEL = "TraQuity registration request v1".getBytes(UTF_8);
  private static final String SURROUNDING_WHITESPACE = "^\\p{Z}+|\\p{Z}+$";

  private final RegistrationDesk registrationDesk;
  private final RegistrationTimeLimits timeLimits;
  private final ThirdPartyAppService thirdPartyAppService;
  private final ChallengeService challengeService;
  private final SessionService sessionService;
  private final ServerIdentity serverIdentity;
  private final TraquityChannel traquityChannel;
  private final Clock clock;
  private final AtomicLong lastRequestId = new AtomicLong();

  @Override
  public RegistrationWindow openRegistrationWindow() {
    RegistrationWindow window = new RegistrationWindow(now().plus(timeLimits.open()));
    registrationDesk.openRegistrationWindow(window.closesAt());
    return window;
  }

  @Override
  public void closeRegistrationWindow() {
    registrationDesk.closeRegistrationWindow();
  }

  @Override
  public Session register(RegistrationRequest registrationRequest)
      throws ForbiddenException, BadRequestException, UnauthorizedException, ConflictException {
    if (!registrationDesk.isOpen(now())) {
      throw new ForbiddenException();
    }
    String name = trimName(registrationRequest.name());
    ThirdPartyAppKey thirdPartyAppKey = ThirdPartyAppKey.decode(registrationRequest.publicKey());
    verifyProof(registrationRequest, thirdPartyAppKey);
    thirdPartyAppService.verifyUnregistered(name, registrationRequest.publicKey());

    RegistrationDeskEntry waiting = toDeskEntry(name, thirdPartyAppKey);
    if (!registrationDesk.admit(waiting, now())) {
      throw new ForbiddenException();
    }
    traquityChannel.send(REGISTRATION_REQUEST);
    return awaitDecision(waiting);
  }

  @Override
  public List<WaitingRegistrationRequest> getRegistrationRequests() {
    return registrationDesk.findWaiting().stream().map(RegistrationDeskEntry::request).toList();
  }

  @Override
  public void decide(long requestId, RegistrationRequestDecision decision) throws BadRequestException, NotFoundException {
    if (decision.decision() != ACCEPT) {
      reject(requestId);
      return;
    }

    thirdPartyAppService.verifyPermissions(decision.permissions());
    RegistrationDeskEntry waiting = take(requestId);
    try {
      ThirdPartyApp thirdPartyApp =
          thirdPartyAppService.createThirdPartyApp(waiting.request().name(), waiting.publicKey(), decision.permissions());
      waiting.outcome().complete(sessionService.createSession(thirdPartyApp.id(), thirdPartyApp.toAuthorities()));
    } catch (RuntimeException e) {
      waiting.outcome().completeExceptionally(e);
      throw e;
    }
  }

  /**
   * Rejects the waiting request, because the shutdown of the web server waits for every request it still serves.
   */
  @EventListener(ContextClosedEvent.class)
  void rejectWaitingRequest() {
    registrationDesk.findWaiting().ifPresent(waiting -> rejectIfWaiting(waiting.request().id()));
  }

  private Session awaitDecision(RegistrationDeskEntry waiting) throws ForbiddenException {
    CompletableFuture.delayedExecutor(timeLimits.decision().toMillis(), MILLISECONDS)
        .execute(() -> rejectIfWaiting(waiting.request().id()));

    Session session = waiting.outcome().join();
    if (session == null) {
      throw new ForbiddenException();
    }
    return session;
  }

  private void rejectIfWaiting(long requestId) {
    try {
      reject(requestId);
    } catch (NotFoundException e) {
      // the user has decided in the meantime
    }
  }

  private void reject(long requestId) throws NotFoundException {
    take(requestId).outcome().complete(null);
  }

  private RegistrationDeskEntry take(long requestId) throws NotFoundException {
    RegistrationDeskEntry taken = registrationDesk.take(requestId).orElseThrow(NotFoundException::new);
    traquityChannel.send(REGISTRATION_REQUEST);
    return taken;
  }

  private void verifyProof(RegistrationRequest registrationRequest, ThirdPartyAppKey thirdPartyAppKey) throws UnauthorizedException {
    challengeService.redeemChallenge(registrationRequest.challenge());
    byte[] challenge = registrationRequest.challenge().value();
    if (!thirdPartyAppKey.hasSigned(registrationRequest.proof(), PROOF_LABEL, challenge, serverIdentity.toFingerprint())) {
      throw new UnauthorizedException();
    }
  }

  private RegistrationDeskEntry toDeskEntry(String name, ThirdPartyAppKey thirdPartyAppKey) {
    String verificationCode = VerificationCode.of(thirdPartyAppKey, serverIdentity);
    WaitingRegistrationRequest request = new WaitingRegistrationRequest(lastRequestId.incrementAndGet(), name, verificationCode);
    return new RegistrationDeskEntry(request, thirdPartyAppKey.toEncoded(), new CompletableFuture<>());
  }

  private OffsetDateTime now() {
    return OffsetDateTime.now(clock);
  }

  private static String trimName(String name) throws BadRequestException {
    String trimmed = name.replaceAll(SURROUNDING_WHITESPACE, "");
    if (trimmed.isEmpty()) {
      throw new BadRequestException();
    }
    return trimmed;
  }
}
