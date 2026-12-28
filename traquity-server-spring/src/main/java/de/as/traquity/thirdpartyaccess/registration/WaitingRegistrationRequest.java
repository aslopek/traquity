package de.as.traquity.thirdpartyaccess.registration;

/**
 * A registration request waiting for a decision.
 *
 * @param id               identifies the request
 * @param name             the name the app declares for itself
 * @param verificationCode the code to compare with the one the app shows
 */
public record WaitingRegistrationRequest(long id, String name, String verificationCode) {}
