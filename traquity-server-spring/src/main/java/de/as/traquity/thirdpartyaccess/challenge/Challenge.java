package de.as.traquity.thirdpartyaccess.challenge;

/**
 * A nonce an app signs to prove that it has a private key.
 *
 * @param value the random bits
 */
public record Challenge(byte[] value) {}
