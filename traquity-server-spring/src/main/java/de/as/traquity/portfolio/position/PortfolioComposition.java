package de.as.traquity.portfolio.position;

import java.math.BigDecimal;
import java.util.List;
import lombok.Data;

@Data
public class PortfolioComposition {

  private String currency;
  private BigDecimal purchaseValueAbsolute;
  private BigDecimal marketValueAbsolute;
  private BigDecimal performanceAbsolute;
  private BigDecimal performanceRelative;
  private List<PortfolioPosition> positions;
}
