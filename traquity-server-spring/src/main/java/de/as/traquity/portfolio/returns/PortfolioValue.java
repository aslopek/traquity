package de.as.traquity.portfolio.returns;

import static java.math.BigDecimal.ZERO;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;
import lombok.Data;

@Data
public class PortfolioValue {

  private final LocalDate date;
  private BigDecimal investedCapital = ZERO;
  private BigDecimal cashPosition = ZERO;
  private BigDecimal absoluteValue = ZERO;
  private BigDecimal returnAbsolute = ZERO;
  private BigDecimal returnRelative = ZERO;
  private BigDecimal xirr = ZERO;
  private Map<Long, BigDecimal> positions = new HashMap<>();
}
