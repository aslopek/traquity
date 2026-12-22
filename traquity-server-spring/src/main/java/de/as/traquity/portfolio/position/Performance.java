package de.as.traquity.portfolio.position;

import java.math.BigDecimal;

interface Performance {

  BigDecimal getCount();

  void setCount(BigDecimal count);

  BigDecimal getPurchaseValueAbsolute();

  void setPurchaseValueAbsolute(BigDecimal purchaseValueAbsolute);

  BigDecimal getCurrentSizeAbsolute();

  void setCurrentSizeAbsolute(BigDecimal currentSizeAbsolute);

  BigDecimal getPerformanceAbsolute();

  void setPerformanceAbsolute(BigDecimal performanceAbsolute);

  BigDecimal getPerformanceRelative();

  void setPerformanceRelative(BigDecimal performanceRelative);
}
