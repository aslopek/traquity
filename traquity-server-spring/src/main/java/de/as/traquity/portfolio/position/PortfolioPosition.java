package de.as.traquity.portfolio.position;

import static java.math.BigDecimal.ZERO;

import java.math.BigDecimal;
import java.util.List;
import lombok.Data;

@Data
public class PortfolioPosition implements Comparable<PortfolioPosition>, Performance {

  private List<Long> securityIds;
  private String displayName;
  private Long securityGroupId;
  private BigDecimal count;
  private BigDecimal purchaseValueAbsolute;
  private BigDecimal purchaseValueRelative;
  private BigDecimal currentSizeAbsolute;
  private BigDecimal currentSizeRelative;
  private BigDecimal performanceAbsolute;
  private BigDecimal performanceRelative;

  PortfolioPosition() {
    count = ZERO;
    purchaseValueAbsolute = ZERO;
    purchaseValueRelative = ZERO;
    currentSizeAbsolute = ZERO;
    currentSizeRelative = ZERO;
    performanceAbsolute = ZERO;
    performanceRelative = ZERO;
  }

  @Override
  public int compareTo(PortfolioPosition other) {
    return this.getCurrentSizeAbsolute().compareTo(other.getCurrentSizeAbsolute());
  }

  public PositionKey getPositionKey() {
    if (this.securityIds.size() == 1) {
      return PositionKey.ofSecurity(securityIds.getFirst());
    } else {
      return PositionKey.ofSecurityGroup(securityGroupId);
    }
  }
}
