package de.as.traquity.portfolio.position;

import static java.math.BigDecimal.ZERO;

import java.math.BigDecimal;
import java.util.List;
import lombok.Data;

@Data
public class PortfolioPosition implements Comparable<PortfolioPosition> {

  private List<Long> securityIds;
  private String displayName;
  private Long securityGroupId;
  private BigDecimal quantity;
  private BigDecimal purchaseValueAbsolute;
  private BigDecimal purchaseValueRelative;
  private BigDecimal marketValueAbsolute;
  private BigDecimal marketValueRelative;
  private BigDecimal returnAbsolute;
  private BigDecimal returnRelative;

  PortfolioPosition() {
    quantity = ZERO;
    purchaseValueAbsolute = ZERO;
    purchaseValueRelative = ZERO;
    marketValueAbsolute = ZERO;
    marketValueRelative = ZERO;
    returnAbsolute = ZERO;
    returnRelative = ZERO;
  }

  @Override
  public int compareTo(PortfolioPosition other) {
    return this.getMarketValueAbsolute().compareTo(other.getMarketValueAbsolute());
  }

  public PositionKey getPositionKey() {
    if (this.securityIds.size() == 1) {
      return PositionKey.ofSecurity(securityIds.getFirst());
    } else {
      return PositionKey.ofSecurityGroup(securityGroupId);
    }
  }
}
