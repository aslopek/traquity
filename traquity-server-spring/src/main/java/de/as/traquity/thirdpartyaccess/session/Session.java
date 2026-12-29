package de.as.traquity.thirdpartyaccess.session;

/**
 * Information passed to a third-party app after its request for data access was accepted.
 *
 * @param thirdPartyAppId identifies the app
 * @param token           the secret that proves the session encoded as a token of 256 random bits in unpadded base64url
 */
public record Session(long thirdPartyAppId, String token) {

  @Override
  public String toString() {
    // toString has to be overridden and exclude the token, otherwise the secret may accidentally be printed
    return "Session[thirdPartyAppId=" + thirdPartyAppId + "]";
  }
}
