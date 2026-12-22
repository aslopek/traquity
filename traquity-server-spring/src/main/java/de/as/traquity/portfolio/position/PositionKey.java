package de.as.traquity.portfolio.position;

/**
 * Identifies a portfolio position. A position of a single security is identified by the security, a position consolidated from a security
 * group by the group. A security and a security group with the same ID are different keys.
 *
 * @param securityId the ID of the security, {@code null} for a security group key
 * @param securityGroupId the ID of the security group, {@code null} for a security key
 */
public record PositionKey(Long securityId, Long securityGroupId) {

  /**
   * Creates the key of a position of a single security.
   *
   * @param securityId the ID of the security
   * @return the key of the security
   */
  public static PositionKey ofSecurity(long securityId) {
    return new PositionKey(securityId, null);
  }

  /**
   * Creates the key of a position consolidated from a security group.
   *
   * @param securityGroupId the ID of the security group
   * @return the key of the security group
   */
  public static PositionKey ofSecurityGroup(long securityGroupId) {
    return new PositionKey(null, securityGroupId);
  }
}
