package de.as.traquity.thirdpartyaccess.registration;

import de.as.traquity.thirdpartyaccess.session.Session;
import java.util.concurrent.CompletableFuture;

/**
 * A registration request together with what its decision needs.
 *
 * @param request   the request
 * @param publicKey the third-party app's encoded public key
 * @param outcome   completes with the session of the registered app, or with null if the request is rejected
 */
record RegistrationDeskEntry(WaitingRegistrationRequest request, byte[] publicKey, CompletableFuture<Session> outcome) {}
