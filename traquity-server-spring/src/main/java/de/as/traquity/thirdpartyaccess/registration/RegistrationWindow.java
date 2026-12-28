package de.as.traquity.thirdpartyaccess.registration;

import java.time.OffsetDateTime;

/**
 * The time in which apps can ask for registration.
 *
 * @param closesAt when the registration window closes automatically
 */
public record RegistrationWindow(OffsetDateTime closesAt) {}
