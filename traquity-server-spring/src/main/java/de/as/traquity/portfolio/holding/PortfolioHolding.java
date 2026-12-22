package de.as.traquity.portfolio.holding;

import static java.math.BigDecimal.ZERO;

import java.math.BigDecimal;
import java.util.List;
import lombok.Data;

@Data
public class PortfolioHolding implements Comparable<PortfolioHolding> {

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

  PortfolioHolding() {
    quantity = ZERO;
    purchaseValueAbsolute = ZERO;
    purchaseValueRelative = ZERO;
    marketValueAbsolute = ZERO;
    marketValueRelative = ZERO;
    returnAbsolute = ZERO;
    returnRelative = ZERO;
  }

  @Override
  public int compareTo(PortfolioHolding other) {
    return this.getMarketValueAbsolute().compareTo(other.getMarketValueAbsolute());
  }

  public HoldingKey getHoldingKey() {
    if (this.securityIds.size() == 1) {
      return HoldingKey.ofSecurity(securityIds.getFirst());
    } else {
      return HoldingKey.ofSecurityGroup(securityGroupId);
    }
  }
}
