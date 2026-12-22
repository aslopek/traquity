package de.as.traquity.portfolio.position;

import java.math.BigDecimal;

interface Performance {

  BigDecimal getCount();

  void setCount(BigDecimal count);

  BigDecimal getPurchaseValueAbsolute();

  void setPurchaseValueAbsolute(BigDecimal purchaseValueAbsolute);

  BigDecimal getMarketValueAbsolute();

  void setMarketValueAbsolute(BigDecimal marketValueAbsolute);

  BigDecimal getPerformanceAbsolute();

  void setPerformanceAbsolute(BigDecimal performanceAbsolute);

  BigDecimal getPerformanceRelative();

  void setPerformanceRelative(BigDecimal performanceRelative);
}
