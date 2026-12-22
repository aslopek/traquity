package de.as.traquity.portfolio.dividend;

import java.math.BigDecimal;
import java.util.LinkedList;
import java.util.List;
import lombok.Data;

@Data
class Dividend {

  private List<Long> securityIds;
  private String displayName;
  private Long securityGroupId;
  private BigDecimal valueAbsoluteGross;
  private BigDecimal valueAbsoluteNet;
  private BigDecimal valueRelativeGross;
  private BigDecimal valueRelativeNet;

  Dividend() {
    securityIds = new LinkedList<>();
  }

  boolean isGrouped() {
    return securityIds.size() > 1;
  }
}
