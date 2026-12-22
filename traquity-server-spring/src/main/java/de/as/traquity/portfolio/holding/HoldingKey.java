package de.as.traquity.portfolio.holding;

/**
 * Identifies a portfolio holding. A holding of a single security is identified by the security, a holding consolidated from a security
 * group by the group. A security and a security group with the same ID are different keys.
 *
 * @param securityId the ID of the security, {@code null} for a security group key
 * @param securityGroupId the ID of the security group, {@code null} for a security key
 */
public record HoldingKey(Long securityId, Long securityGroupId) {

  /**
   * Creates the key of a holding of a single security.
   *
   * @param securityId the ID of the security
   * @return the key of the security
   */
  public static HoldingKey ofSecurity(long securityId) {
    return new HoldingKey(securityId, null);
  }

  /**
   * Creates the key of a holding consolidated from a security group.
   *
   * @param securityGroupId the ID of the security group
   * @return the key of the security group
   */
  public static HoldingKey ofSecurityGroup(long securityGroupId) {
    return new HoldingKey(null, securityGroupId);
  }
}
