package de.as.traquity.thirdpartyaccess.registration;

import de.as.traquity.thirdpartyaccess.challenge.Challenge;

/**
 * Data provided by third-party apps when they request to be registered.
 *
 * @param name      the name the third-party app declares for itself
 * @param publicKey the third-party app's encoded public key
 * @param challenge the challenge the proof was made for
 * @param proof     the signature proving that the app has the private key and sees TraQuity's certificate
 */
public record RegistrationRequest(String name, byte[] publicKey, Challenge challenge, byte[] proof) {}
