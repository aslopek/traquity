package de.as.traquity.common.authorization;

/**
 * Sends messages to the TraQuity UI.
 */
public interface TraquityChannel {

  /**
   * Sends a message to every connected client. Clients that cannot be reached are skipped.
   *
   * @param subject what changed
   */
  void send(TraquitySubject subject);
}
