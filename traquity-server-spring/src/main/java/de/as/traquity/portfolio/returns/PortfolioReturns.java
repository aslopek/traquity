package de.as.traquity.portfolio.returns;

import static java.math.BigDecimal.ZERO;

import java.math.BigDecimal;
import java.util.List;
import lombok.Data;

@Data
public class PortfolioReturns {

  private List<PortfolioValue> values;
  private BigDecimal extendedInternalRateOfReturn = ZERO;
}
