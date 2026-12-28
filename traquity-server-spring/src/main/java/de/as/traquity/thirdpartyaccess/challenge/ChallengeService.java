package de.as.traquity.thirdpartyaccess.challenge;

import de.as.traquity.common.error.UnauthorizedException;

/**
 * Issues the challenges apps sign for their proofs.
 */
public interface ChallengeService {

  /**
   * Issues a challenge that is valid for one minute.
   *
   * @return the challenge, 256 random bits
   */
  Challenge createChallenge();

  /**
   * Uses up a challenge.
   *
   * @param challenge the challenge to use
   * @throws UnauthorizedException if the challenge is unknown, expired or already used
   */
  void redeemChallenge(Challenge challenge) throws UnauthorizedException;
}
